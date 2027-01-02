export default function SettingsLoading() {
  return (
    <div className="space-y-3">
      <div className="fc-skeleton h-16 w-72 rounded-[16px]" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="fc-skeleton h-12 rounded-[22px] xl:col-span-3 xl:h-72" />
        <div className="fc-skeleton h-80 rounded-[22px] xl:col-span-9" />
      </div>
    </div>
  );
}
