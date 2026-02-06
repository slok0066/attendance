export default function AttendanceBadge({ status, source }) {
  const normalizedStatus = status === "present" ? "present" : "absent";
  const className = normalizedStatus === "present" ? "badge present" : "badge absent";
  const label = normalizedStatus === "present" ? "Present" : "Absent";

  return <span className={className}>{label}</span>;
}
