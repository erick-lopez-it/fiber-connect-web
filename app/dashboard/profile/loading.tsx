export default function ProfileLoading() {
  return (
    <div className="space-y-3">
      <div className="fc-skeleton h-16 w-64 rounded-[16px]" />
      <div className="fc-skeleton h-36 w-full rounded-[22px]" />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="fc-skeleton h-64 rounded-[22px] lg:col-span-7" />
        <div className="fc-skeleton h-64 rounded-[22px] lg:col-span-5" />
      </div>
    </div>
  );
}
