import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CalendarCheck2 } from "lucide-react";
import { createEvent } from "../services/eventService";
import { getApiErrorMessage } from "../services/api";
import EventForm from "../components/events/EventForm";
import type { EventFormValues } from "../components/events/eventFormSchema";

const DEFAULT_VALUES: EventFormValues = {
  title: "",
  description: "",
  category: "Social",
  image: "",
  address: "",
  date: "",
  startTime: "10:00",
  endTime: "12:00",
  maxParticipants: 20,
  isPrivate: false,
};

function CreateEvent() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (
    values: EventFormValues,
    coordinates: [number, number] | null
  ) => {
    if (!coordinates) return;

    try {
      setServerError(null);
      const isoDate = new Date(`${values.date}T${values.startTime}:00`).toISOString();

      const response = await createEvent({
        ...values,
        date: isoDate,
        coordinates,
      });

      navigate(`/events/${response.event._id}`);
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Unable to create event. Please try again.")
      );
    }
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <Link
          to="/my-events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-orange-600"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Events
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-slate-900 sm:text-[28px]">
              Host a Free Event
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Set up a local meetup in four short steps. All Connectly events
              are free, and public events appear within 10 km.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-700">
            <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            Free event
          </span>
        </div>
      </div>

      <EventForm
        mode="create"
        defaultValues={DEFAULT_VALUES}
        serverError={serverError}
        submitLabel="Create event"
        submittingLabel="Creating event..."
        cancelTo="/my-events"
        onSubmit={handleSubmit}
      />
    </div>
  );
}

export default CreateEvent;
