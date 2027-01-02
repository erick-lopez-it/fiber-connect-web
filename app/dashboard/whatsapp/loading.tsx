export default function WhatsAppLoading() {
  return (
    <div className="min-w-0 space-y-3">
      <div className="fc-skeleton h-16 w-72 max-w-full rounded-[18px]" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="fc-skeleton h-96 rounded-[22px] xl:col-span-3" />
        <div className="fc-skeleton h-96 rounded-[22px] xl:col-span-5" />
        <div className="fc-skeleton h-96 rounded-[22px] xl:col-span-4" />
      </div>
    </div>
  );
}
