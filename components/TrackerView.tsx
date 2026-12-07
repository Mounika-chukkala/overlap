import { STATUS_LABEL, type Founder, type Outreach, type OutreachStatus } from "@/lib/types";

const STATUSES: OutreachStatus[] = ["drafted", "test_sent", "replied", "meeting", "passed"];

export function TrackerView({
  founders,
  outreach,
  onChange,
}: {
  founders: Founder[];
  outreach: Record<string, Outreach>;
  onChange: (id: string, patch: Partial<Outreach>) => void;
}) {
  const byId = new Map(founders.map((person) => [person.id, person]));
  const rows = Object.entries(outreach)
    .map(([id, item]) => ({ id, item, founder: byId.get(id) }))
    .filter((row) => row.founder)
    .sort((a, b) => b.item.updatedAt.localeCompare(a.item.updatedAt));

  const counts = STATUSES.map((status) => ({
    status,
    count: rows.filter((row) => row.item.status === status).length,
  })).filter((item) => item.count > 0);

  if (!rows.length) {
    return (
      <div className="tracker empty-tracker">
        <p className="kicker">Tracker</p>
        <h1>No one is on the list yet.</h1>
        <p>Open a founder and the draft is logged here. Update the status when something happens outside the tool.</p>
      </div>
    );
  }

  return (
    <div className="tracker">
      <div className="tracker-head">
        <div>
          <p className="kicker">Tracker</p>
          <h1>Who you drafted, and what happened next.</h1>
        </div>
        <ul className="count-pills">
          {counts.map((item) => (
            <li key={item.status}>
              {item.count} {STATUS_LABEL[item.status].toLowerCase()}
            </li>
          ))}
        </ul>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Person</th>
              <th>Company</th>
              <th>Status</th>
              <th>Note</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id, item, founder }) => (
              <tr key={id}>
                <td>
                  <strong>{founder?.name}</strong>
                  <span>{founder?.role}</span>
                </td>
                <td>{founder?.company}</td>
                <td>
                  <select
                    className="status"
                    value={item.status}
                    onChange={(event) => onChange(id, { status: event.target.value as OutreachStatus })}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABEL[status]}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    defaultValue={item.note}
                    placeholder="Replied, booked, or not a fit"
                    onBlur={(event) => {
                      if (event.target.value !== item.note) onChange(id, { note: event.target.value });
                    }}
                  />
                </td>
                <td className="when">
                  {new Date(item.updatedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  {item.testTo ? <span>Test to {item.testTo}</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
