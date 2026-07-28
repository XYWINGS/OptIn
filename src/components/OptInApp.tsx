"use client";

import {
  Activity,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Database,
  Edit3,
  LayoutDashboard,
  LoaderCircle,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  FormEvent,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  AGE_CATEGORIES,
  type AgeCategory,
  type EventInput,
  type EventRecord,
  type OverviewData,
  type Participant,
  type ParticipantInput,
  type ParticipationStatus,
  type School,
  type SchoolInput,
} from "@/lib/types";

type View = "overview" | "schools" | "participants" | "events";
type ModalState =
  | { kind: "school"; item?: School }
  | { kind: "event"; item?: EventRecord }
  | { kind: "participant"; item?: Participant }
  | null;

const EMPTY_DATA: OverviewData = {
  schools: [],
  events: [],
  participants: [],
};

const NAV_ITEMS: {
  id: View;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "schools", label: "Schools", icon: Building2 },
  { id: "participants", label: "Participants", icon: Users },
  { id: "events", label: "Events", icon: CalendarDays },
];

const VIEW_COPY: Record<View, { eyebrow: string; title: string; copy: string }> = {
  overview: {
    eyebrow: "English Day operations",
    title: "Participation overview",
    copy: "A live view of registration and attendance across every school and event.",
  },
  schools: {
    eyebrow: "Institutions",
    title: "Schools",
    copy: "Add participating schools and review their attendance at a glance.",
  },
  participants: {
    eyebrow: "Registration",
    title: "Participants",
    copy: "Assign students to schools and events, then update attendance in one click.",
  },
  events: {
    eyebrow: "Programme",
    title: "Events",
    copy: "Create the event catalogue and define the appropriate age category.",
  },
};

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
  };
  if (!response.ok) {
    throw new Error(body.error ?? "The request could not be completed.");
  }
  return body as T;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function attendanceRate(school: School) {
  if (!school.participantCount) return 0;
  return Math.round((school.presentCount / school.participantCount) * 100);
}

function EmptyState({
  icon,
  title,
  copy,
  action,
}: {
  icon: ReactNode;
  title: string;
  copy: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{copy}</p>
      {action}
    </div>
  );
}

export function OptInApp() {
  const [view, setView] = useState<View>("overview");
  const [data, setData] = useState<OverviewData>(EMPTY_DATA);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [saving, setSaving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [statusBusy, setStatusBusy] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ParticipationStatus>(
    "all",
  );
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [eventFilter, setEventFilter] = useState("all");

  const loadData = useCallback(async () => {
    try {
      setLoadError("");
      const nextData = await requestJson<OverviewData>("/api/overview");
      setData(nextData);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not connect to MongoDB.",
      );
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const presentCount = data.participants.filter(
    (participant) => participant.status === "present",
  ).length;
  const absentCount = data.participants.length - presentCount;
  const overallRate = data.participants.length
    ? Math.round((presentCount / data.participants.length) * 100)
    : 0;

  const filteredParticipants = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.participants.filter((participant) => {
      const matchesSearch =
        !query ||
        participant.name.toLowerCase().includes(query) ||
        participant.schoolName.toLowerCase().includes(query) ||
        participant.eventName.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "all" || participant.status === statusFilter;
      const matchesSchool =
        schoolFilter === "all" || participant.schoolId === schoolFilter;
      const matchesEvent =
        eventFilter === "all" || participant.eventId === eventFilter;
      return matchesSearch && matchesStatus && matchesSchool && matchesEvent;
    });
  }, [
    data.participants,
    eventFilter,
    schoolFilter,
    search,
    statusFilter,
  ]);

  function navigate(nextView: View) {
    setView(nextView);
    setMenuOpen(false);
  }

  function showToast(message: string) {
    setToast(message);
  }

  async function removeSchool(school: School) {
    const message =
      school.participantCount > 0
        ? `Delete ${school.name} and its ${school.participantCount} participant${
            school.participantCount === 1 ? "" : "s"
          }? This cannot be undone.`
        : `Delete ${school.name}?`;
    if (!window.confirm(message)) return;
    try {
      await requestJson(`/api/schools/${school.id}`, { method: "DELETE" });
      await loadData();
      showToast("School deleted.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Delete failed.");
    }
  }

  async function removeEvent(event: EventRecord) {
    if (!window.confirm(`Delete ${event.name}?`)) return;
    try {
      await requestJson(`/api/events/${event.id}`, { method: "DELETE" });
      await loadData();
      showToast("Event deleted.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Delete failed.");
    }
  }

  async function removeParticipant(participant: Participant) {
    if (!window.confirm(`Remove ${participant.name}?`)) return;
    try {
      await requestJson(`/api/participants/${participant.id}`, {
        method: "DELETE",
      });
      await loadData();
      showToast("Participant removed.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Delete failed.");
    }
  }

  async function setParticipantStatus(
    participant: Participant,
    status: ParticipationStatus,
  ) {
    if (participant.status === status || statusBusy) return;
    setStatusBusy(participant.id);
    setData((current) => ({
      ...current,
      participants: current.participants.map((item) =>
        item.id === participant.id ? { ...item, status } : item,
      ),
    }));
    try {
      await requestJson<Participant>(`/api/participants/${participant.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadData();
    } catch (error) {
      await loadData();
      showToast(
        error instanceof Error ? error.message : "Status update failed.",
      );
    } finally {
      setStatusBusy("");
    }
  }

  const copy = VIEW_COPY[view];
  const canAddParticipant =
    data.schools.length > 0 && data.events.length > 0;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Sparkles size={18} strokeWidth={2.2} />
          </div>
          <div>
            <strong>OptIn</strong>
            <span>Event administration</span>
          </div>
        </div>

        <nav className="side-nav" aria-label="Main navigation">
          <span className="nav-label">Workspace</span>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={view === item.id ? "nav-item active" : "nav-item"}
                key={item.id}
                onClick={() => navigate(item.id)}
                type="button"
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.id === "participants" && data.participants.length > 0 && (
                  <small>{data.participants.length}</small>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-status">
          <span
            className={`connection-dot ${loadError ? "offline" : ""}`}
            aria-hidden="true"
          />
          <div>
            <strong>{loadError ? "Database offline" : "MongoDB connected"}</strong>
            <span>{loadError ? "Check the local service" : "Local workspace"}</span>
          </div>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main">
        <header className="topbar">
          <button
            className="icon-button menu-button"
            type="button"
            aria-label="Open navigation"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={20} />
          </button>
          <div className="topbar-title">
            <Activity size={16} />
            <span>English Day control desk</span>
          </div>
          <div className="live-chip">
            <span className="live-dot" />
            {presentCount} present
          </div>
        </header>

        <div className="content">
          <section className="page-heading">
            <div>
              <p className="eyebrow">{copy.eyebrow}</p>
              <h1>{copy.title}</h1>
              <p className="page-copy">{copy.copy}</p>
            </div>
            <div className="heading-actions">
              {view === "schools" && (
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => setModal({ kind: "school" })}
                >
                  <Plus size={17} /> Add school
                </button>
              )}
              {view === "events" && (
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => setModal({ kind: "event" })}
                >
                  <Plus size={17} /> Add event
                </button>
              )}
              {view === "participants" && (
                <button
                  className="primary-button"
                  type="button"
                  disabled={!canAddParticipant}
                  onClick={() => setModal({ kind: "participant" })}
                >
                  <Plus size={17} /> Add participant
                </button>
              )}
              <button
                className="icon-button refresh-button"
                type="button"
                aria-label="Refresh data"
                onClick={() => void loadData()}
              >
                <RefreshCw size={17} />
              </button>
            </div>
          </section>

          {!loaded ? (
            <div className="loading-panel">
              <LoaderCircle className="spin" size={24} />
              <span>Opening the control desk…</span>
            </div>
          ) : loadError ? (
            <div className="error-panel">
              <div className="error-icon">
                <Database size={22} />
              </div>
              <div>
                <strong>MongoDB is not available</strong>
                <p>
                  {loadError} Start the local MongoDB service, then refresh this
                  page.
                </p>
              </div>
              <button
                className="secondary-button"
                type="button"
                onClick={() => void loadData()}
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              {view === "overview" && (
                <Overview
                  data={data}
                  presentCount={presentCount}
                  absentCount={absentCount}
                  overallRate={overallRate}
                  onNavigate={navigate}
                  onStatusChange={setParticipantStatus}
                  statusBusy={statusBusy}
                />
              )}
              {view === "schools" && (
                <Schools
                  schools={data.schools}
                  onAdd={() => setModal({ kind: "school" })}
                  onEdit={(item) => setModal({ kind: "school", item })}
                  onDelete={(item) => void removeSchool(item)}
                />
              )}
              {view === "events" && (
                <Events
                  events={data.events}
                  onAdd={() => setModal({ kind: "event" })}
                  onEdit={(item) => setModal({ kind: "event", item })}
                  onDelete={(item) => void removeEvent(item)}
                />
              )}
              {view === "participants" && (
                <Participants
                  participants={filteredParticipants}
                  total={data.participants.length}
                  schools={data.schools}
                  events={data.events}
                  search={search}
                  statusFilter={statusFilter}
                  schoolFilter={schoolFilter}
                  eventFilter={eventFilter}
                  canAdd={canAddParticipant}
                  statusBusy={statusBusy}
                  onSearch={setSearch}
                  onStatusFilter={setStatusFilter}
                  onSchoolFilter={setSchoolFilter}
                  onEventFilter={setEventFilter}
                  onAdd={() => setModal({ kind: "participant" })}
                  onEdit={(item) => setModal({ kind: "participant", item })}
                  onDelete={(item) => void removeParticipant(item)}
                  onStatusChange={setParticipantStatus}
                  onNavigate={navigate}
                />
              )}
            </>
          )}
        </div>
      </main>

      {modal && (
        <EditorModal
          state={modal}
          schools={data.schools}
          events={data.events}
          saving={saving}
          onClose={() => setModal(null)}
          onSave={async (payload) => {
            setSaving(true);
            try {
              const item = modal.item;
              const base = `/api/${modal.kind}s`;
              await requestJson(item ? `${base}/${item.id}` : base, {
                method: item ? "PATCH" : "POST",
                body: JSON.stringify(payload),
              });
              await loadData();
              setModal(null);
              showToast(
                `${modal.kind[0].toUpperCase()}${modal.kind.slice(1)} ${
                  item ? "updated" : "added"
                }.`,
              );
            } catch (error) {
              showToast(
                error instanceof Error ? error.message : "Save failed.",
              );
            } finally {
              setSaving(false);
            }
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <CircleAlert size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}

function Overview({
  data,
  presentCount,
  absentCount,
  overallRate,
  onNavigate,
  onStatusChange,
  statusBusy,
}: {
  data: OverviewData;
  presentCount: number;
  absentCount: number;
  overallRate: number;
  onNavigate: (view: View) => void;
  onStatusChange: (
    participant: Participant,
    status: ParticipationStatus,
  ) => void;
  statusBusy: string;
}) {
  const recent = data.participants.slice(0, 5);
  return (
    <>
      <div className="stat-grid">
        <article className="stat-card gold">
          <div className="stat-icon">
            <Users size={19} />
          </div>
          <div>
            <span>Registered</span>
            <strong>{data.participants.length}</strong>
            <small>Across {data.schools.length} schools</small>
          </div>
        </article>
        <article className="stat-card green">
          <div className="stat-icon">
            <UserCheck size={19} />
          </div>
          <div>
            <span>Present</span>
            <strong>{presentCount}</strong>
            <small>{overallRate}% attendance rate</small>
          </div>
        </article>
        <article className="stat-card red">
          <div className="stat-icon">
            <Clock3 size={19} />
          </div>
          <div>
            <span>Absent</span>
            <strong>{absentCount}</strong>
            <small>Awaiting check-in</small>
          </div>
        </article>
        <article className="stat-card blue">
          <div className="stat-icon">
            <CalendarDays size={19} />
          </div>
          <div>
            <span>Events</span>
            <strong>{data.events.length}</strong>
            <small>Active programme items</small>
          </div>
        </article>
      </div>

      <div className="overview-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">Attendance</p>
              <h2>School progress</h2>
            </div>
            <button
              className="text-button"
              type="button"
              onClick={() => onNavigate("schools")}
            >
              View schools <ChevronRight size={15} />
            </button>
          </div>
          {data.schools.length ? (
            <div className="progress-list">
              {data.schools.slice(0, 6).map((school) => {
                const rate = attendanceRate(school);
                return (
                  <div className="progress-row" key={school.id}>
                    <div className="avatar">{initials(school.name)}</div>
                    <div className="progress-main">
                      <div className="progress-copy">
                        <strong>{school.name}</strong>
                        <span>
                          {school.presentCount}/{school.participantCount}
                        </span>
                      </div>
                      <div className="progress-track">
                        <span style={{ width: `${rate}%` }} />
                      </div>
                    </div>
                    <small>{rate}%</small>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Building2 size={24} />}
              title="No schools yet"
              copy="Add the first participating school to begin registration."
              action={
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => onNavigate("schools")}
                >
                  Go to schools
                </button>
              }
            />
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">Quick check-in</p>
              <h2>Recently updated</h2>
            </div>
            <button
              className="text-button"
              type="button"
              onClick={() => onNavigate("participants")}
            >
              View all <ChevronRight size={15} />
            </button>
          </div>
          {recent.length ? (
            <div className="recent-list">
              {recent.map((participant) => (
                <div className="recent-row" key={participant.id}>
                  <div className="person-avatar">
                    {initials(participant.name)}
                  </div>
                  <div className="recent-copy">
                    <strong>{participant.name}</strong>
                    <span>
                      {participant.eventName} · Grade {participant.grade}
                    </span>
                  </div>
                  <StatusControl
                    participant={participant}
                    busy={statusBusy === participant.id}
                    compact
                    onChange={onStatusChange}
                  />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Users size={24} />}
              title="No participants yet"
              copy="Participants will appear here after they are registered."
            />
          )}
        </section>
      </div>
    </>
  );
}

function Schools({
  schools,
  onAdd,
  onEdit,
  onDelete,
}: {
  schools: School[];
  onAdd: () => void;
  onEdit: (item: School) => void;
  onDelete: (item: School) => void;
}) {
  if (!schools.length) {
    return (
      <section className="panel">
        <EmptyState
          icon={<Building2 size={26} />}
          title="Add your first school"
          copy="Schools organise participants and make attendance reporting easier."
          action={
            <button className="primary-button" type="button" onClick={onAdd}>
              <Plus size={17} /> Add school
            </button>
          }
        />
      </section>
    );
  }

  return (
    <div className="school-grid">
      {schools.map((school) => {
        const rate = attendanceRate(school);
        return (
          <article className="school-card" key={school.id}>
            <div className="card-topline">
              <div className="school-identity">
                <div className="school-crest">{initials(school.name)}</div>
                <div>
                  <h2>{school.name}</h2>
                  <span>{school.participantCount} participants</span>
                </div>
              </div>
              <div className="card-actions">
                <button
                  className="mini-button"
                  type="button"
                  aria-label={`Edit ${school.name}`}
                  onClick={() => onEdit(school)}
                >
                  <Edit3 size={15} />
                </button>
                <button
                  className="mini-button danger"
                  type="button"
                  aria-label={`Delete ${school.name}`}
                  onClick={() => onDelete(school)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            <div className="attendance-summary">
              <div>
                <span>Present</span>
                <strong>{school.presentCount}</strong>
              </div>
              <div>
                <span>Absent</span>
                <strong>
                  {school.participantCount - school.presentCount}
                </strong>
              </div>
              <div>
                <span>Rate</span>
                <strong>{rate}%</strong>
              </div>
            </div>
            <div className="progress-track large">
              <span style={{ width: `${rate}%` }} />
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Events({
  events,
  onAdd,
  onEdit,
  onDelete,
}: {
  events: EventRecord[];
  onAdd: () => void;
  onEdit: (item: EventRecord) => void;
  onDelete: (item: EventRecord) => void;
}) {
  if (!events.length) {
    return (
      <section className="panel">
        <EmptyState
          icon={<CalendarDays size={26} />}
          title="Create the event programme"
          copy="Add events before assigning participants to the programme."
          action={
            <button className="primary-button" type="button" onClick={onAdd}>
              <Plus size={17} /> Add event
            </button>
          }
        />
      </section>
    );
  }

  return (
    <div className="event-grid">
      {events.map((event, index) => (
        <article className="event-card" key={event.id}>
          <div className={`event-number tone-${(index % 4) + 1}`}>
            {String(index + 1).padStart(2, "0")}
          </div>
          <div className="event-card-body">
            <div className="event-card-heading">
              <div>
                <span className="category-badge">{event.ageCategory}</span>
                <h2>{event.name}</h2>
              </div>
              <div className="card-actions">
                <button
                  className="mini-button"
                  type="button"
                  aria-label={`Edit ${event.name}`}
                  onClick={() => onEdit(event)}
                >
                  <Edit3 size={15} />
                </button>
                <button
                  className="mini-button danger"
                  type="button"
                  aria-label={`Delete ${event.name}`}
                  onClick={() => onDelete(event)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            <p>{event.description}</p>
            <div className="event-footer">
              <Users size={15} />
              {event.participantCount} participant
              {event.participantCount === 1 ? "" : "s"}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function Participants({
  participants,
  total,
  schools,
  events,
  search,
  statusFilter,
  schoolFilter,
  eventFilter,
  canAdd,
  statusBusy,
  onSearch,
  onStatusFilter,
  onSchoolFilter,
  onEventFilter,
  onAdd,
  onEdit,
  onDelete,
  onStatusChange,
  onNavigate,
}: {
  participants: Participant[];
  total: number;
  schools: School[];
  events: EventRecord[];
  search: string;
  statusFilter: "all" | ParticipationStatus;
  schoolFilter: string;
  eventFilter: string;
  canAdd: boolean;
  statusBusy: string;
  onSearch: (value: string) => void;
  onStatusFilter: (value: "all" | ParticipationStatus) => void;
  onSchoolFilter: (value: string) => void;
  onEventFilter: (value: string) => void;
  onAdd: () => void;
  onEdit: (item: Participant) => void;
  onDelete: (item: Participant) => void;
  onStatusChange: (
    participant: Participant,
    status: ParticipationStatus,
  ) => void;
  onNavigate: (view: View) => void;
}) {
  if (!canAdd && total === 0) {
    return (
      <section className="panel">
        <EmptyState
          icon={<Users size={26} />}
          title="Prepare registration first"
          copy="Add at least one school and one event before registering participants."
          action={
            <div className="empty-actions">
              {!schools.length && (
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => onNavigate("schools")}
                >
                  Add a school
                </button>
              )}
              {!events.length && (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => onNavigate("events")}
                >
                  Add an event
                </button>
              )}
            </div>
          }
        />
      </section>
    );
  }

  return (
    <section className="panel participant-panel">
      <div className="filter-bar">
        <label className="search-field">
          <Search size={16} />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search participant, school or event"
            aria-label="Search participants"
          />
        </label>
        <select
          value={schoolFilter}
          onChange={(event) => onSchoolFilter(event.target.value)}
          aria-label="Filter by school"
        >
          <option value="all">All schools</option>
          {schools.map((school) => (
            <option key={school.id} value={school.id}>
              {school.name}
            </option>
          ))}
        </select>
        <select
          value={eventFilter}
          onChange={(event) => onEventFilter(event.target.value)}
          aria-label="Filter by event"
        >
          <option value="all">All events</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>
              {event.name}
            </option>
          ))}
        </select>
      </div>
      <div className="status-filter" aria-label="Filter by status">
        {(["all", "present", "absent"] as const).map((status) => (
          <button
            className={statusFilter === status ? "active" : ""}
            type="button"
            key={status}
            onClick={() => onStatusFilter(status)}
          >
            {status[0].toUpperCase() + status.slice(1)}
          </button>
        ))}
        <span>
          Showing {participants.length} of {total}
        </span>
      </div>

      {participants.length ? (
        <div className="table-wrap">
          <table className="participant-table">
            <thead>
              <tr>
                <th>Participant</th>
                <th>School</th>
                <th>Event</th>
                <th>Grade</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {participants.map((participant) => (
                <tr key={participant.id}>
                  <td data-label="Participant">
                    <div className="participant-name">
                      <div className="person-avatar">
                        {initials(participant.name)}
                      </div>
                      <strong>{participant.name}</strong>
                    </div>
                  </td>
                  <td data-label="School">{participant.schoolName}</td>
                  <td data-label="Event">{participant.eventName}</td>
                  <td data-label="Grade">{participant.grade}</td>
                  <td data-label="Status">
                    <StatusControl
                      participant={participant}
                      busy={statusBusy === participant.id}
                      onChange={onStatusChange}
                    />
                  </td>
                  <td>
                    <div className="card-actions table-actions">
                      <button
                        className="mini-button"
                        type="button"
                        aria-label={`Edit ${participant.name}`}
                        onClick={() => onEdit(participant)}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        className="mini-button danger"
                        type="button"
                        aria-label={`Delete ${participant.name}`}
                        onClick={() => onDelete(participant)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={<Search size={24} />}
          title={total ? "No matching participants" : "No participants yet"}
          copy={
            total
              ? "Adjust the search or filters to see more results."
              : "Register the first participant to start check-in."
          }
          action={
            !total ? (
              <button className="primary-button" type="button" onClick={onAdd}>
                <Plus size={17} /> Add participant
              </button>
            ) : undefined
          }
        />
      )}
    </section>
  );
}

function StatusControl({
  participant,
  busy,
  compact = false,
  onChange,
}: {
  participant: Participant;
  busy: boolean;
  compact?: boolean;
  onChange: (
    participant: Participant,
    status: ParticipationStatus,
  ) => void;
}) {
  return (
    <div className={`status-control ${compact ? "compact" : ""}`}>
      <button
        className={participant.status === "present" ? "present active" : ""}
        type="button"
        disabled={busy}
        onClick={() => onChange(participant, "present")}
        aria-label={`Mark ${participant.name} present`}
      >
        {busy && participant.status !== "present" ? (
          <LoaderCircle className="spin" size={12} />
        ) : (
          <Check size={12} />
        )}
        Present
      </button>
      <button
        className={participant.status === "absent" ? "absent active" : ""}
        type="button"
        disabled={busy}
        onClick={() => onChange(participant, "absent")}
        aria-label={`Mark ${participant.name} absent`}
      >
        {busy && participant.status !== "absent" ? (
          <LoaderCircle className="spin" size={12} />
        ) : (
          <X size={12} />
        )}
        Absent
      </button>
    </div>
  );
}

function EditorModal({
  state,
  schools,
  events,
  saving,
  onClose,
  onSave,
}: {
  state: Exclude<ModalState, null>;
  schools: School[];
  events: EventRecord[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: SchoolInput | EventInput | ParticipantInput) => Promise<void>;
}) {
  const title = `${state.item ? "Edit" : "Add"} ${state.kind}`;
  const [schoolName, setSchoolName] = useState(
    state.kind === "school" ? (state.item?.name ?? "") : "",
  );
  const eventItem = state.kind === "event" ? state.item : undefined;
  const [eventName, setEventName] = useState(eventItem?.name ?? "");
  const [description, setDescription] = useState(eventItem?.description ?? "");
  const [ageCategory, setAgeCategory] = useState<AgeCategory>(
    eventItem?.ageCategory ?? AGE_CATEGORIES[0],
  );
  const participantItem =
    state.kind === "participant" ? state.item : undefined;
  const [participantName, setParticipantName] = useState(
    participantItem?.name ?? "",
  );
  const [grade, setGrade] = useState(participantItem?.grade ?? 6);
  const [schoolId, setSchoolId] = useState(
    participantItem?.schoolId ?? schools[0]?.id ?? "",
  );
  const [eventId, setEventId] = useState(
    participantItem?.eventId ?? events[0]?.id ?? "",
  );
  const [status, setStatus] = useState<ParticipationStatus>(
    participantItem?.status ?? "absent",
  );

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (state.kind === "school") {
      await onSave({ name: schoolName });
      return;
    }
    if (state.kind === "event") {
      await onSave({
        name: eventName,
        description,
        ageCategory,
      });
      return;
    }
    await onSave({
      name: participantName,
      grade,
      schoolId,
      eventId,
      status,
    });
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="section-kicker">
              {state.item ? "Update record" : "New record"}
            </p>
            <h2 id="modal-title">{title}</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(event) => void submit(event)}>
          {state.kind === "school" && (
            <label className="field">
              <span>School name</span>
              <input
                required
                autoFocus
                maxLength={120}
                value={schoolName}
                onChange={(event) => setSchoolName(event.target.value)}
                placeholder="e.g. Trinity College Kandy"
              />
            </label>
          )}

          {state.kind === "event" && (
            <>
              <label className="field">
                <span>Event name</span>
                <input
                  required
                  autoFocus
                  maxLength={120}
                  value={eventName}
                  onChange={(event) => setEventName(event.target.value)}
                  placeholder="e.g. Prepared Speech"
                />
              </label>
              <label className="field">
                <span>Age category</span>
                <select
                  value={ageCategory}
                  onChange={(event) =>
                    setAgeCategory(event.target.value as AgeCategory)
                  }
                >
                  {AGE_CATEGORIES.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Description</span>
                <textarea
                  required
                  rows={5}
                  maxLength={1200}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the event format, expectations, or judging criteria."
                />
                <small>{description.length}/1200</small>
              </label>
            </>
          )}

          {state.kind === "participant" && (
            <>
              <label className="field">
                <span>Participant name</span>
                <input
                  required
                  autoFocus
                  maxLength={120}
                  value={participantName}
                  onChange={(event) => setParticipantName(event.target.value)}
                  placeholder="Full name"
                />
              </label>
              <div className="field-grid">
                <label className="field">
                  <span>Grade</span>
                  <select
                    value={grade}
                    onChange={(event) => setGrade(Number(event.target.value))}
                  >
                    {Array.from({ length: 8 }, (_, index) => index + 6).map(
                      (item) => (
                        <option key={item} value={item}>
                          Grade {item}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <label className="field">
                  <span>Status</span>
                  <select
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as ParticipationStatus)
                    }
                  >
                    <option value="absent">Absent</option>
                    <option value="present">Present</option>
                  </select>
                </label>
              </div>
              <label className="field">
                <span>School</span>
                <select
                  required
                  value={schoolId}
                  onChange={(event) => setSchoolId(event.target.value)}
                >
                  {schools.map((school) => (
                    <option key={school.id} value={school.id}>
                      {school.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Event</span>
                <select
                  required
                  value={eventId}
                  onChange={(event) => setEventId(event.target.value)}
                >
                  {events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.name} — {event.ageCategory}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          <div className="modal-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? (
                <LoaderCircle className="spin" size={16} />
              ) : (
                <Check size={16} />
              )}
              {state.item ? "Save changes" : `Add ${state.kind}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
