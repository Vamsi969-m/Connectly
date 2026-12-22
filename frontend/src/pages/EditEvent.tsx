import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { getEventById, updateEvent } from "../services/eventService";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import ErrorBanner from "../components/common/ErrorBanner";
import EventForm from "../components/events/EventForm";
import type { EventFormValues } from "../components/events/eventFormSchema";

function toLocalDateInput(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function EditEvent() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [defaultValues, setDefaultValues] = useState<EventFormValues | null>(null);
  const [initialCoordinates, setInitialCoordinates] = useState<
    [number, number] | null
  >(null);
  const [minCapacity, setMinCapacity] = useState(2);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setLoadError(null);
      const response = await getEventById(id);
      const event = response.event;

      const organizerId =
        typeof event.organizer === "string"
          ? event.organizer
          : event.organizer?._id;

      if (organizerId !== user?._id) {
        setLoadError("Only the event organizer can edit this event.");
        return;
      }

      setMinCapacity(Math.max(2, event.participants?.length || 0));
      setInitialCoordinates(event.location?.coordinates?.coordinates || null);
      setDefaultValues({
        title: event.title,
        description: event.description,
        category: event.category,
        image: event.image || "",
        address: event.location?.address || "",
        date: toLocalDateInput(event.date),
        startTime: event.startTime,
        endTime: event.endTime,
        maxParticipants: event.maxParticipants,
        isPrivate: event.isPrivate,
      });
    } catch (error) {
      setLoadError(getApiErrorMessage(error, "Unable to load event details."));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  const handleSubmit = async (
    values: EventFormValues,
    coordinates: [number, number] | null
  ) => {
    if (!id) return;

    try {
      setServerError(null);
      const isoDate = new Date(`${values.date}T${values.startTime}:00`).toISOString();

      await updateEvent(id, {
        ...values,
        date: isoDate,
        ...(coordinates ? { coordinates } : {}),
      });

      navigate(`/events/${id}`);
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Failed to update event. Please try again.")
      );
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-orange-600" aria-hidden="true" />
      </div>
    );
  }

  if (loadError || !defaultValues) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <ErrorBanner
          message={loadError || "Unable to load event details."}
          onRetry={loadEvent}
        />
        <Link
          to="/my-events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Events
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <Link
          to={`/events/${id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-orange-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Event
        </Link>
        <h1 className="mt-3 text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
          Edit Event
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Accepted participants receive a notification when you save updates.
        </p>
      </div>

      <EventForm
        mode="edit"
        defaultValues={defaultValues}
        initialCoordinates={initialCoordinates}
        minCapacity={minCapacity}
        serverError={serverError}
        submitLabel="Save changes"
        submittingLabel="Saving changes..."
        cancelTo={`/events/${id}`}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

export default EditEvent;
