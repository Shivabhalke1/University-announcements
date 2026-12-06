export function googleCalendarEventUrl({
  title,
  isoDate,
  description,
  location,
}: {
  title: string;
  isoDate: string;
  description?: string;
  location?: string | null;
}) {
  const start = isoDate.replace(/-/g, "");
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  const end = d.toISOString().slice(0, 10).replace(/-/g, "");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${start}/${end}`,
    details: description || "",
    location: location || "REVA University",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsEvent({
  title,
  isoDate,
  description,
  location,
}: {
  title: string;
  isoDate: string;
  description?: string;
  location?: string | null;
}) {
  const dateCompact = isoDate.replace(/-/g, "");
  const safeTitle = title.replace(/[\r\n,;]/g, " ").trim();
  const safeDesc = (description || "").replace(/[\r\n]/g, " ").trim();
  const safeLoc = (location || "").replace(/[\r\n,;]/g, " ").trim();

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NOIR//University Announcement Summarizer//EN",
    "BEGIN:VEVENT",
    `UID:${dateCompact}-${Math.random().toString(36).slice(2, 10)}@noir-m50`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
    `DTSTART;VALUE=DATE:${dateCompact}`,
    `SUMMARY:${safeTitle}`,
    safeDesc ? `DESCRIPTION:${safeDesc}` : "",
    safeLoc ? `LOCATION:${safeLoc}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${dateCompact}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
