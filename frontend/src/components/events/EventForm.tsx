import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarDays,
  CheckCircle2,
  Image as ImageIcon,
  MapPin,
  Sparkles,
  Type,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { EventCategory } from "../../types";
import {
  buildEventFormSchema,
  EVENT_CATEGORIES,
  type EventFormValues,
} from "./eventFormSchema";
import { useGeolocation } from "../../hooks/useGeolocation";
import LocationPickerMap from "./LocationPickerMap";
import { Field, Input, Textarea } from "../common/Input";
import FilterDropdown from "../common/FilterDropdown";
import ErrorBanner from "../common/ErrorBanner";
import Button from "../common/Button";

const CATEGORY_OPTIONS = EVENT_CATEGORIES.map((category) => ({
  value: category,
  label: category,
}));

const IMAGE_URL_PATTERN = /^https?:\/\/.+/i;

interface FormSectionProps {
  step: string;
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}

function FormSection({
  step,
  icon: Icon,
  title,
  description,
  children,
}: FormSectionProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-600">
            Step {step}
          </p>
          <h2 className="mt-0.5 text-base font-extrabold tracking-tight text-slate-900">
            {title}
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

interface EventFormProps {
  mode: "create" | "edit";
  defaultValues: EventFormValues;
  initialCoordinates?: [number, number] | null;
  minCapacity?: number;
  serverError?: string | null;
  submitLabel: string;
  submittingLabel: string;
  cancelTo: string;
  onSubmit: (
    values: EventFormValues,
    coordinates: [number, number] | null
  ) => Promise<void>;
}

function EventForm({
  mode,
  defaultValues,
  initialCoordinates = null,
  minCapacity = 2,
  serverError = null,
  submitLabel,
  submittingLabel,
  cancelTo,
  onSubmit,
}: EventFormProps) {
  const {
    coordinates: geoCoords,
    status: geoStatus,
    requestLocation,
  } = useGeolocation({ autoRequest: false });

  const [pickedCoords, setPickedCoords] = useState<[number, number] | null>(
    initialCoordinates
  );
  const [coordsError, setCoordsError] = useState<string | null>(null);
  const [imageValue, setImageValue] = useState(defaultValues.image);
  const [imageError, setImageError] = useState(false);
  const [titleValue, setTitleValue] = useState(defaultValues.title);
  const [category, setCategory] = useState<EventCategory>(defaultValues.category);

  useEffect(() => {
    if (geoCoords) {
      queueMicrotask(() => {
        setPickedCoords([
          Number(geoCoords.longitude.toFixed(6)),
          Number(geoCoords.latitude.toFixed(6)),
        ]);
        setCoordsError(null);
      });
    }
  }, [geoCoords]);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(
      buildEventFormSchema({ requireFuture: mode === "create" })
    ),
    defaultValues,
  });

  const handleValid = async (values: EventFormValues) => {
    if (mode === "create" && !pickedCoords) {
      setCoordsError("Please select the event location on the map.");
      return;
    }
    if (minCapacity > 2 && values.maxParticipants < minCapacity) {
      setError("maxParticipants", {
        message: `Capacity cannot be less than the ${minCapacity} accepted participants.`,
      });
      return;
    }
    await onSubmit(values, pickedCoords);
  };

  const trimmedImage = imageValue.trim();
  const showImagePreview =
    Boolean(trimmedImage) && IMAGE_URL_PATTERN.test(trimmedImage) && !imageError;

  return (
    <div className="space-y-4">
      {serverError && <ErrorBanner message={serverError} />}

      <form
        onSubmit={handleSubmit(handleValid)}
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
        noValidate
      >
        <div className="min-w-0 space-y-6">
          <FormSection
            step="01"
            icon={Sparkles}
            title="Event basics"
            description="Give your event a clear name and tell people what to expect."
          >
            <div className="space-y-5">
              <Field
                label="Event title"
                htmlFor="title"
                required
                error={errors.title?.message}
              >
                <Input
                  id="title"
                  type="text"
                  maxLength={100}
                  placeholder="Sunday Morning Park Run"
                  leadingIcon={<Type className="h-4 w-4" />}
                  invalid={Boolean(errors.title)}
                  {...register("title", {
                    onChange: (event) => setTitleValue(event.target.value),
                  })}
                />
              </Field>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Category"
                  htmlFor="category"
                  required
                  error={errors.category?.message}
                >
                  <FilterDropdown
                    id="category"
                    value={category}
                    onChange={(value) => {
                      const next = value as EventCategory;
                      setCategory(next);
                      setValue("category", next, { shouldValidate: true });
                    }}
                    options={CATEGORY_OPTIONS}
                    ariaLabel="Event category"
                    className="block w-full [&>select]:h-[42px] [&>select]:w-full [&>select]:rounded-xl [&>select]:text-sm [&>select]:font-medium"
                  />
                </Field>

                <Field
                  label="Cover image URL"
                  htmlFor="image"
                  error={errors.image?.message}
                  hint="Optional. Use a direct https image link."
                >
                  <Input
                    id="image"
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    leadingIcon={<ImageIcon className="h-4 w-4" />}
                    invalid={Boolean(errors.image)}
                    {...register("image", {
                      onChange: (event) => {
                        setImageValue(event.target.value);
                        setImageError(false);
                      },
                    })}
                  />
                </Field>
              </div>

              <Field
                label="Description"
                htmlFor="description"
                required
                error={errors.description?.message}
                hint="Tell attendees what to bring, where to meet, and what to expect."
              >
                <Textarea
                  id="description"
                  rows={4}
                  maxLength={1000}
                  placeholder="Describe what attendees should expect, what to bring, and where to meet."
                  invalid={Boolean(errors.description)}
                  {...register("description")}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection
            step="02"
            icon={CalendarDays}
            title="Date and time"
            description={
              mode === "edit"
                ? "Keep the current date if the event started in the past. Participants get a notification when the schedule changes."
                : "Pick a future date. Choose a clear start and end time."
            }
          >
            <div className="grid gap-5 sm:grid-cols-3">
              <Field
                label="Date"
                htmlFor="date"
                required
                error={errors.date?.message}
              >
                <Input
                  id="date"
                  type="date"
                  invalid={Boolean(errors.date)}
                  {...register("date")}
                />
              </Field>

              <Field
                label="Start time"
                htmlFor="startTime"
                required
                error={errors.startTime?.message}
              >
                <Input
                  id="startTime"
                  type="time"
                  invalid={Boolean(errors.startTime)}
                  {...register("startTime")}
                />
              </Field>

              <Field
                label="End time"
                htmlFor="endTime"
                required
                error={errors.endTime?.message}
              >
                <Input
                  id="endTime"
                  type="time"
                  invalid={Boolean(errors.endTime)}
                  {...register("endTime")}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection
            step="03"
            icon={MapPin}
            title="Location"
            description="Add the venue address and drop a pin on the map. Exact coordinates are never shown to other users."
          >
            <div className="space-y-4">
              <Field
                label="Venue or neighborhood address"
                htmlFor="address"
                required
                error={errors.address?.message}
              >
                <Input
                  id="address"
                  type="text"
                  placeholder="Cubbon Park Main Gate, Bengaluru"
                  leadingIcon={<MapPin className="h-4 w-4" />}
                  invalid={Boolean(errors.address)}
                  {...register("address")}
                />
              </Field>

              <LocationPickerMap
                value={pickedCoords}
                onChange={(coords) => {
                  setPickedCoords(coords);
                  setCoordsError(null);
                }}
                onUseMyLocation={requestLocation}
                locating={geoStatus === "requesting"}
              />
              {coordsError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {coordsError}
                </p>
              )}
            </div>
          </FormSection>

          <FormSection
            step="04"
            icon={Users}
            title="Capacity and privacy"
            description="Set the guest limit and decide who can find the event."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label={`Maximum participants (${minCapacity}–500)`}
                htmlFor="maxParticipants"
                required
                error={errors.maxParticipants?.message}
                hint="Join requests stop when the event is full."
              >
                <Input
                  id="maxParticipants"
                  type="number"
                  min={minCapacity}
                  max={500}
                  invalid={Boolean(errors.maxParticipants)}
                  {...register("maxParticipants", { valueAsNumber: true })}
                />
              </Field>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-orange-200">
                <input
                  type="checkbox"
                  {...register("isPrivate")}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-orange-600"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-800">
                    Private event
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                    Private events do not appear in public 10 km discovery.
                    Only the organizer, accepted guests, and people with a
                    pending request can open the event page.
                  </span>
                </span>
              </label>
            </div>
          </FormSection>

          <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-card">
            <Button to={cancelTo} variant="outline">
              Cancel
            </Button>
            <Button
              type="submit"
              loading={isSubmitting}
              icon={isSubmitting ? undefined : <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            >
              {isSubmitting ? submittingLabel : submitLabel}
            </Button>
          </div>
        </div>

        {/* Sticky preview and tips */}
        <aside className="space-y-5 lg:sticky lg:top-[92px] lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            <div className="relative aspect-[16/10] overflow-hidden bg-orange-50">
              {showImagePreview ? (
                <img
                  src={trimmedImage}
                  alt="Event cover preview"
                  className="h-full w-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="brand-gradient flex h-full w-full flex-col items-center justify-center gap-2 text-white">
                  <ImageIcon className="h-8 w-8" aria-hidden="true" />
                  <span className="text-xs font-semibold">
                    Cover image preview
                  </span>
                </div>
              )}
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-emerald-700 shadow-sm backdrop-blur">
                100% Free
              </span>
            </div>
            <div className="p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-600">
                Preview
              </p>
              <p className="mt-1 line-clamp-2 text-sm font-extrabold tracking-tight text-slate-900">
                {titleValue.trim() || "Your event title"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {category} · Free community event
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#151515] p-5 text-white shadow-card">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-orange-400">
              Good to know
            </p>
            <ul className="mt-4 space-y-3">
              {[
                "Free to host and free to join",
                "Public events appear within 10 km",
                "You approve every join request",
                "Accepted guests unlock the group chat",
              ].map((tip) => (
                <li key={tip} className="flex items-start gap-2.5 text-xs leading-relaxed text-white/75">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-orange-400"
                    aria-hidden="true"
                  />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default EventForm;
