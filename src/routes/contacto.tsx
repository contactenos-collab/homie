import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent, type ReactNode } from "react";
import { z } from "zod";
import { meta, PageHero, WhatsAppButton } from "@/components/site";
import { faqs, neighborhoods, PHONE_NUMBER, services } from "@/content/homi";
import { bookingMessage, waLink, type BookingData } from "@/lib/whatsapp";

export const Route = createFileRoute("/contacto")({
  head: () =>
    meta(
      "Solicitar servicio para estudiantes en Pamplona | HOMI",
      "Cuéntanos qué necesitas y te respondemos por WhatsApp o teléfono. Preguntas frecuentes de HOMI Pamplona.",
      "/contacto",
    ),
  component: Contacto,
});

const req = (m: string) => z.string().trim().min(1, m);
const schema = z.object({
  nombre: req("Indica tu nombre").max(80),
  telefono: z
    .string()
    .trim()
    .regex(/^[+\d\s]{9,16}$/, "Introduce un teléfono válido"),
  email: z.string().trim().max(120).email("Correo no válido").or(z.literal("")),
  tipo: req("Elige una opción"),
  servicio: req("Elige un servicio"),
  barrio: req("Elige tu barrio"),
  fecha: req("Indica una fecha"),
  horario: req("Elige un horario"),
  frecuencia: req("Elige la frecuencia"),
  descripcion: z.string().trim().max(600),
  privacidad: z.literal(true, {
    errorMap: () => ({ message: "Debes aceptar la política de privacidad" }),
  }),
});

const field =
  "mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-ring";

/** Campos del formulario, en el orden en que aparecen en pantalla (para llevar el foco al primer error). */
const FIELD_ORDER = [
  "nombre",
  "telefono",
  "email",
  "tipo",
  "servicio",
  "barrio",
  "fecha",
  "horario",
  "frecuencia",
  "descripcion",
  "privacidad",
];
const TEXT_KEYS = FIELD_ORDER.filter((k) => k !== "privacidad");

type ControlProps = {
  id: string;
  "aria-invalid": boolean;
  "aria-required"?: boolean | undefined;
  "aria-describedby"?: string | undefined;
};

const fieldId = (n: string) => `f-${n}`;
const errorId = (n: string) => `f-${n}-error`;

function controlProps(n: string, error: string | undefined, required: boolean): ControlProps {
  return {
    id: fieldId(n),
    "aria-invalid": !!error,
    "aria-required": required || undefined,
    "aria-describedby": error ? errorId(n) : undefined,
  };
}

function FieldError({ n, message }: { n: string; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p id={errorId(n)} className="mt-1 text-sm text-destructive" role="alert">
      {message}
    </p>
  );
}

function Field({
  n,
  label,
  required = true,
  error,
  className = "",
  children,
}: {
  n: string;
  label: string;
  required?: boolean;
  error?: string | undefined;
  className?: string | undefined;
  children: (p: ControlProps) => ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={fieldId(n)} className="block text-sm font-bold text-navy">
        {label}
        {required && <span aria-hidden> *</span>}
      </label>
      {children(controlProps(n, error, required))}
      <FieldError n={n} message={error} />
    </div>
  );
}

function SelectField({
  n,
  label,
  opts,
  error,
}: {
  n: string;
  label: string;
  opts: string[];
  error?: string | undefined;
}) {
  return (
    <Field n={n} label={label} error={error}>
      {(p) => (
        <select name={n} defaultValue="" className={field} {...p}>
          <option value="" disabled>
            Selecciona…
          </option>
          {opts.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      )}
    </Field>
  );
}

function TextField({
  n,
  label,
  type = "text",
  autoComplete,
  required = true,
  error,
  className,
}: {
  n: string;
  label: string;
  type?: string;
  autoComplete?: string | undefined;
  required?: boolean;
  error?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <Field n={n} label={label} required={required} error={error} className={className}>
      {(p) => <input name={n} type={type} autoComplete={autoComplete} className={field} {...p} />}
    </Field>
  );
}

function Contacto() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [link, setLink] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const base = Object.fromEntries(TEXT_KEYS.map((k) => [k, String(fd.get(k) ?? "")]));
    const parsed = schema.safeParse({ ...base, privacidad: fd.get("privacidad") === "on" });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[String(i.path[0])] ||= i.message));
      setErrors(errs);
      setLink(null);
      const firstInvalid = FIELD_ORDER.find((k) => errs[k]);
      if (firstInvalid) form.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setErrors({});
    const url = waLink(bookingMessage(parsed.data as unknown as BookingData));
    setLink(url);
    window.open(url, "_blank", "noopener");
  }

  const answeredFaqs = faqs.filter((f): f is { q: string; a: string } => f.a !== null);

  return (
    <>
      <PageHero eyebrow="Contacto" title="Solicita tu servicio">
        Rellena el formulario y se abrirá WhatsApp con tu solicitud. También puedes llamarnos al +
        {PHONE_NUMBER}. Te responderemos con disponibilidad y condiciones; la reserva no queda
        confirmada hasta entonces.
      </PageHero>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 lg:grid-cols-[3fr_2fr]">
        <form
          onSubmit={onSubmit}
          noValidate
          className="card-soft grid gap-4 p-6 sm:grid-cols-2 md:p-8"
        >
          <TextField n="nombre" label="Nombre" autoComplete="name" error={errors["nombre"]} />
          <TextField
            n="telefono"
            label="Teléfono"
            type="tel"
            autoComplete="tel"
            error={errors["telefono"]}
          />
          <TextField
            n="email"
            label="Correo (opcional)"
            type="email"
            autoComplete="email"
            required={false}
            error={errors["email"]}
            className="sm:col-span-2"
          />
          <SelectField
            n="tipo"
            label="Soy"
            opts={["Estudiante", "Padre / madre", "Otro"]}
            error={errors["tipo"]}
          />
          <SelectField
            n="servicio"
            label="Servicio"
            opts={[
              ...services.map((s) => `${s.name} — ${s.tagline}`),
              "No lo sé, necesito orientación",
            ]}
            error={errors["servicio"]}
          />
          <SelectField
            n="barrio"
            label="Barrio de Pamplona"
            opts={neighborhoods}
            error={errors["barrio"]}
          />
          <TextField n="fecha" label="Fecha deseada" type="date" error={errors["fecha"]} />
          <SelectField
            n="horario"
            label="Horario"
            opts={["Mañana", "Mediodía", "Tarde", "Flexible"]}
            error={errors["horario"]}
          />
          <SelectField
            n="frecuencia"
            label="Frecuencia"
            opts={["Puntual", "Semanal", "Quincenal", "Mensual"]}
            error={errors["frecuencia"]}
          />
          <Field
            n="descripcion"
            label="Cuéntanos qué necesitas"
            required={false}
            className="sm:col-span-2"
          >
            {(p) => (
              <textarea
                name="descripcion"
                rows={4}
                maxLength={600}
                className={field}
                placeholder="No incluyas tu dirección completa; la pediremos más adelante si hace falta."
                {...p}
              />
            )}
          </Field>
          <div className="sm:col-span-2">
            <label className="flex gap-2 text-sm">
              <input
                type="checkbox"
                name="privacidad"
                className="mt-1 size-4 accent-[var(--accent)]"
                {...controlProps("privacidad", errors["privacidad"], true)}
              />
              <span>
                He leído y acepto la{" "}
                <Link to="/legal" className="underline">
                  política de privacidad
                </Link>{" "}
                y consiento que HOMI use estos datos para responder a mi solicitud.{" "}
                <span aria-hidden>*</span>
              </span>
            </label>
            <FieldError n="privacidad" message={errors["privacidad"]} />
          </div>
          <button type="submit" className="btn btn-accent sm:col-span-2">
            Enviar solicitud por WhatsApp
          </button>
          {/* Región siempre presente: los lectores de pantalla anuncian el texto que se inserta en ella. */}
          <div role="status" aria-live="polite" className="sm:col-span-2">
            {link && (
              <p className="rounded-xl bg-secondary p-3 text-sm">
                Hemos preparado tu mensaje. Si WhatsApp no se ha abierto,{" "}
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline"
                >
                  pulsa aquí
                </a>{" "}
                y envíalo, o llámanos al{" "}
                <a href={`tel:+${PHONE_NUMBER}`} className="font-bold underline">
                  +{PHONE_NUMBER}
                </a>
                .
              </p>
            )}
          </div>
        </form>
        <aside className="space-y-4">
          <div className="rounded-3xl bg-navy p-6 text-navy-foreground">
            <h2 className="text-xl font-semibold text-sun">¿Prefieres escribir directamente?</h2>
            <p className="mt-2 text-sm">Cuéntanos qué necesitas por WhatsApp.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <WhatsAppButton />
              <a href={`tel:+${PHONE_NUMBER}`} className="btn btn-accent">
                Llamar al +{PHONE_NUMBER}
              </a>
            </div>
          </div>
        </aside>
      </section>

      <section className="mx-auto max-w-3xl px-4 pt-20" id="faq">
        <h2 className="text-3xl font-semibold">Preguntas frecuentes</h2>
        <div className="mt-6 space-y-3">
          {answeredFaqs.map((f) => (
            <details key={f.q} className="card-soft group p-5">
              <summary className="cursor-pointer list-none font-bold text-navy">{f.q}</summary>
              <p className="mt-3 text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
