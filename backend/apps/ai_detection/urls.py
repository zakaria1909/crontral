from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AnomalyListView,
    AnomalyPredictionViewSet,
    ModelPerformanceViewSet,
    RecommendationListView,
    RunDetectionView,
    TrainModelView,
)

app_name = 'ai_detection'

router = DefaultRouter()
router.register('predictions', AnomalyPredictionViewSet, basename='prediction')
router.register('models', ModelPerformanceViewSet, basename='model-version')

urlpatterns = [
    path('anomalies/', AnomalyListView.as_view(), name='anomalies'),
    path('recommendations/', RecommendationListView.as_view(), name='recommendations'),
    path('run-detection/', RunDetectionView.as_view(), name='run-detection'),
    path('train-model/', TrainModelView.as_view(), name='train-model'),
    path('', include(router.urls)),
]
