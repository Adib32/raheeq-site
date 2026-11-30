/** Marks text the site wrote for clarity (not the book's words), as the content rules require. */
export function Tabsit({ className = "" }: { className?: string }) {
  return (
    <span className={`tabsit ${className}`} title="كتبه الموقع للتوضيح، وليس من نص الكتاب">
      تبسيط
    </span>
  );
}
