export default function ContactLoading() {
  return (
    <div className="min-w-0 space-y-3">
      <div className="fc-skeleton h-16 w-80 max-w-full rounded-[18px]" />
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div className="fc-skeleton h-112 rounded-[22px] xl:col-span-7" />
        <div className="hidden fc-skeleton h-112 rounded-[22px] xl:block xl:col-span-5" />
      </div>
    </div>
  );
}
