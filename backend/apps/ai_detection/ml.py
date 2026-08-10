"""
Logika inti AI Detection.

Ada 2 lapis deteksi:
1. Rule-based (heuristik) — jalan dari data pertama, bandingin tiap eksekusi
   baru dengan rata-rata & standar deviasi histori job yang sama.
2. Isolation Forest — begitu ada cukup data (>= MIN_TRAINING_SAMPLES) per
   organization, admin bisa training model beneran lewat endpoint
   /api/ai-detection/train-model/. Setelah aktif, model ini yang dipakai
   untuk prediksi selanjutnya (bukan rule-based lagi).
"""
import statistics
from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.utils import timezone

from .models import AIModelType, AIModelVersion, AnomalyPrediction, PredictionLabel

MIN_HISTORY_FOR_RULES = 5
MIN_TRAINING_SAMPLES = 20
FEATURE_KEYS = ('duration_seconds', 'exit_code', 'fail_frequency_7d', 'hour_of_day', 'cpu_usage_percent', 'ram_usage_percent')

MODELS_DIR = Path(getattr(settings, 'AI_MODELS_DIR', settings.BASE_DIR / 'ml_models'))


def _fail_frequency_7d(cron_job, before_time, exclude_id=None):
    from apps.cron_jobs.models import ExecutionStatus, JobExecution

    qs = JobExecution.objects.filter(
        cron_job=cron_job,
        status=ExecutionStatus.FAILED,
        started_at__gte=before_time - timedelta(days=7),
        started_at__lt=before_time,
    )
    if exclude_id:
        qs = qs.exclude(id=exclude_id)
    return qs.count()


def build_feature_vector(execution) -> dict:
    """Ekstrak fitur mentah dari satu JobExecution (dipakai training maupun inference)."""
    fail_freq = _fail_frequency_7d(execution.cron_job, execution.started_at, exclude_id=execution.id)
    return {
        'duration_seconds': execution.duration_seconds or 0.0,
        'exit_code': execution.exit_code if execution.exit_code is not None else -1,
        'fail_frequency_7d': fail_freq,
        'hour_of_day': execution.started_at.hour,
        'cpu_usage_percent': execution.cpu_usage_percent or 0.0,
        'ram_usage_percent': execution.ram_usage_percent or 0.0,
    }


def _rule_based_predict(execution):
    """Bandingkan eksekusi ini dengan histori job yang sama (mean/std durasi + frekuensi gagal)."""
    from apps.cron_jobs.models import JobExecution

    history_durations = list(
        JobExecution.objects.filter(cron_job=execution.cron_job, duration_seconds__isnull=False)
        .exclude(id=execution.id)
        .order_by('-started_at')
        .values_list('duration_seconds', flat=True)[:50]
    )

    features = build_feature_vector(execution)
    fail_freq = features['fail_frequency_7d']
    duration = features['duration_seconds']

    if len(history_durations) < MIN_HISTORY_FOR_RULES:
        return PredictionLabel.NORMAL, 0.0, None, 'Belum cukup data histori job ini untuk dianalisis (minimal 5 eksekusi).', features

    mean = statistics.mean(history_durations)
    raw_std = statistics.pstdev(history_durations)
    # Floor standar deviasi ke minimum yang bermakna (0.5 detik). Tanpa ini, job yang
    # durasinya selalu nyaris konstan (~0s) bisa menghasilkan z-score meledak besar
    # cuma karena beda sepersekian milidetik, padahal itu gak berarti apa-apa.
    std = max(raw_std, 0.5)
    z_score = (duration - mean) / std

    label = PredictionLabel.NORMAL
    reasons = []

    if execution.status == 'failed':
        if fail_freq >= 3:
            label = PredictionLabel.CRITICAL
            reasons.append(f'Job ini sudah gagal {fail_freq}x dalam 7 hari terakhir — kemungkinan ada masalah yang belum diperbaiki.')
        else:
            label = PredictionLabel.WARNING
            reasons.append('Eksekusi ini gagal. Periksa log stderr untuk detail errornya.')

    if z_score > 3:
        label = PredictionLabel.CRITICAL
        reasons.append(f'Durasi {duration:.1f}s jauh lebih lama dari biasanya (rata-rata {mean:.1f}s, {z_score:.1f}x standar deviasi).')
    elif z_score > 1.5 and label == PredictionLabel.NORMAL:
        label = PredictionLabel.WARNING
        reasons.append(f'Durasi {duration:.1f}s lebih lama dari biasanya (rata-rata {mean:.1f}s).')

    recommendation = ' '.join(reasons) if reasons else None
    score = round(z_score, 3)
    confidence = min(len(history_durations) / 50, 1.0)  # makin banyak histori, makin yakin

    return label, score, confidence, recommendation, features


def _load_active_model(organization):
    version = AIModelVersion.objects.filter(
        organization=organization, is_active=True, model_type=AIModelType.ISOLATION_FOREST,
    ).first()
    if version is None:
        return None, None

    model_path = MODELS_DIR / str(organization.id) / f'{version.version}.joblib'
    if not model_path.exists():
        return None, None

    import joblib
    bundle = joblib.load(model_path)
    return version, bundle


def _isolation_forest_predict(execution, version, bundle):
    features = build_feature_vector(execution)
    vector = [[features[k] for k in FEATURE_KEYS]]

    scaler = bundle['scaler']
    model = bundle['model']
    scaled = scaler.transform(vector)

    raw_score = float(model.decision_function(scaled)[0])  # makin negatif = makin anomali

    # Skor deket nol itu "nanggung" — model sendiri gak yakin. Daripada nge-flag apapun
    # yang negatif dikit aja (bikin berisik/false-positive), kasih zona netral dulu:
    # cuma skor yang cukup jauh dari nol yang dianggap anomali beneran.
    WARNING_THRESHOLD = -0.05
    CRITICAL_THRESHOLD = -0.15

    if raw_score < CRITICAL_THRESHOLD:
        label = PredictionLabel.CRITICAL
    elif raw_score < WARNING_THRESHOLD:
        label = PredictionLabel.WARNING
    else:
        label = PredictionLabel.NORMAL

    recommendation = None
    if label != PredictionLabel.NORMAL:
        recommendation = (
            f'Model AI ({version.model_type}) mendeteksi kombinasi durasi/exit_code/resource eksekusi ini '
            f'menyimpang dari pola normal job ini (skor anomali: {raw_score:.3f}).'
        )

    # Confidence dihitung dari seberapa jauh skor ini dari batas WARNING_THRESHOLD,
    # bukan dari nol — jadi skor yang baru aja lewat batas confidence-nya rendah,
    # dan makin jauh ke arah anomali confidence-nya makin tinggi.
    confidence = min(abs(raw_score - WARNING_THRESHOLD) * 2, 1.0) if label != PredictionLabel.NORMAL else min(abs(raw_score) * 2, 1.0)
    return label, round(raw_score, 3), confidence, recommendation, features


def score_execution(execution):
    """
    Skor satu JobExecution: pakai model Isolation Forest aktif kalau ada,
    kalau tidak fallback ke rule-based. Simpan/update AnomalyPrediction.
    Dipanggil otomatis tiap agent lapor hasil eksekusi (status != running).
    """
    organization = execution.cron_job.server.organization
    version, bundle = _load_active_model(organization)

    if version and bundle:
        label, score, confidence, recommendation, features = _isolation_forest_predict(execution, version, bundle)
        model_type = version.model_type
    else:
        label, score, confidence, recommendation, features = _rule_based_predict(execution)
        model_type = AIModelType.RULE_BASED

    prediction, _created = AnomalyPrediction.objects.update_or_create(
        job_execution=execution,
        defaults={
            'model_type': model_type,
            'label': label,
            'anomaly_score': score,
            'confidence': confidence,
            'features': features,
            'recommendation': recommendation,
        },
    )
    return prediction


def run_detection_for_organization(organization):
    """Skor ulang semua JobExecution yang belum punya AnomalyPrediction di organization ini."""
    from apps.cron_jobs.models import ExecutionStatus, JobExecution

    executions = JobExecution.objects.filter(
        cron_job__server__organization=organization,
        status__in=[ExecutionStatus.SUCCESS, ExecutionStatus.FAILED],
        anomaly_prediction__isnull=True,
    ).select_related('cron_job', 'cron_job__server')

    count = 0
    for execution in executions:
        score_execution(execution)
        count += 1
    return count


def train_isolation_forest(organization):
    """
    Latih model Isolation Forest baru dari histori JobExecution organization ini.
    Butuh minimal MIN_TRAINING_SAMPLES eksekusi selesai (success/failed).
    """
    from apps.cron_jobs.models import ExecutionStatus, JobExecution
    from sklearn.ensemble import IsolationForest
    from sklearn.preprocessing import StandardScaler
    import joblib

    executions = list(
        JobExecution.objects.filter(
            cron_job__server__organization=organization,
            status__in=[ExecutionStatus.SUCCESS, ExecutionStatus.FAILED],
        ).select_related('cron_job', 'cron_job__server').order_by('-started_at')[:2000]
    )

    if len(executions) < MIN_TRAINING_SAMPLES:
        raise ValueError(
            f'Butuh minimal {MIN_TRAINING_SAMPLES} data eksekusi selesai untuk training. '
            f'Saat ini baru ada {len(executions)}.',
        )

    feature_dicts = [build_feature_vector(e) for e in executions]
    matrix = [[f[k] for k in FEATURE_KEYS] for f in feature_dicts]

    scaler = StandardScaler()
    scaled = scaler.fit_transform(matrix)

    model = IsolationForest(contamination=0.1, random_state=42, n_estimators=100)
    model.fit(scaled)

    version_label = timezone.now().strftime('%Y%m%d-%H%M%S')
    org_dir = MODELS_DIR / str(organization.id)
    org_dir.mkdir(parents=True, exist_ok=True)
    model_path = org_dir / f'{version_label}.joblib'
    joblib.dump({'scaler': scaler, 'model': model}, model_path)

    AIModelVersion.objects.filter(organization=organization, is_active=True).update(is_active=False)

    version = AIModelVersion.objects.create(
        organization=organization,
        model_type=AIModelType.ISOLATION_FOREST,
        version=version_label,
        training_data_size=len(executions),
        is_active=True,
        trained_at=timezone.now(),
    )
    return version
