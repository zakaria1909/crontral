import StatusExecutionsView from '@/components/dashboard/StatusExecutionsView';

export default function LogsSuccessPage() {
  return (
    <StatusExecutionsView
      status="success"
      titleKey="pages.logsSuccess.title"
      descriptionKey="pages.logsSuccess.subtitle"
      emptyMessageKey="pages.logsSuccess.empty"
    />
  );
}
