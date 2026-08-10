import StatusExecutionsView from '@/components/dashboard/StatusExecutionsView';

export default function LogsFailedPage() {
  return (
    <StatusExecutionsView
      status="failed"
      titleKey="pages.logsFailed.title"
      descriptionKey="pages.logsFailed.subtitle"
      emptyMessageKey="pages.logsFailed.empty"
    />
  );
}
