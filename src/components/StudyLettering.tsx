export function StudyMonth({ name, year }: { name: string; year?: string | number }) {
  if (year === undefined) return name
  return <>{name}{' '}<StudyYear year={year} /></>
}

export function StudyYear({ year }: { year: string | number }) {
  return <span className="study-year">{year}</span>
}

export function StudyToday() {
  return <span className="study-today-text">Today</span>
}
