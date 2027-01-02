export default function CustomersLoading() {
  return (
    <div className="space-y-4">
      <div className="fc-skeleton h-16 w-72 rounded-[16px]" />
      <div className="fc-skeleton h-14 w-full rounded-[20px]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="fc-skeleton h-40 rounded-[20px]" />
        <div className="fc-skeleton h-40 rounded-[20px]" />
        <div className="fc-skeleton h-40 rounded-[20px]" />
      </div>
    </div>
  );
}
