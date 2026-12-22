export function formatTimeAgo(date: string): string {
  const notificationDate = new Date(date);
  const now = new Date();

  const difference = now.getTime() - notificationDate.getTime();

  if (Number.isNaN(notificationDate.getTime()) || difference < 0) {
    return "Just now";
  }

  const seconds = Math.floor(difference / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  }

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }

  if (days === 1) {
    return "Yesterday";
  }

  if (days < 7) {
    return `${days} days ago`;
  }

  return notificationDate.toLocaleDateString();
}