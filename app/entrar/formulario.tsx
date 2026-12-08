"use client";

import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  LockKeyhole,
  Mail,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import styles from "../acceso.module.css";
import MarcoAcceso from "../marco-acceso";

type Tipo = "estudiante" | "personal";

export default function Formulario({
  logo,
  institucion,
  codigo,
}: {
  logo: string;
  institucion: string;
  codigo: string;
}) {
  const router = useRouter();
  const [tipo, setTipo] = useState<Tipo>("estudiante");
  const [identificador, setIdentificador] = useState("");
  const [secreto, setSecreto] = useState("");
  const [mostrarSecreto, setMostrarSecreto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const esEstudiante = tipo === "estudiante";
  const etiquetaSecreto = esEstudiante ? "PIN" : "Contraseña";
  const IconoIdentificador = esEstudiante ? IdCard : Mail;
  const IconoVisibilidad = mostrarSecreto ? EyeOff : Eye;
  const accionVisibilidad = mostrarSecreto ? "Ocultar" : "Mostrar";

  function cambiarTipo(nuevo: Tipo) {
    if (nuevo === tipo) return;

    setTipo(nuevo);
    setError(null);
    setIdentificador("");
    setSecreto("");
    setMostrarSecreto(false);
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (cargando || !identificador || !secreto) return;

    setError(null);
    setCargando(true);

    try {
      const respuesta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tipo, identificador, secreto }),
      });

      const datos = (await respuesta.json()) as { error?: string };

      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo entrar");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("No hay conexión con el servidor");
    } finally {
      setCargando(false);
    }
  }

  return (
    <MarcoAcceso
      logo={logo}
      institucion={institucion}
      codigo={codigo}
      titulo="Inicia sesión"
      descripcion={esEstudiante ? "Usa tu NIE y tu PIN." : "Usa tu correo institucional."}
    >
        <div className={styles.accountSwitch} role="group" aria-label="Tipo de cuenta">
          <button
            type="button"
            aria-pressed={esEstudiante}
            disabled={cargando}
            onClick={() => cambiarTipo("estudiante")}
          >
            <GraduationCap aria-hidden="true" size={18} />
            Estudiante
          </button>
          <button
            type="button"
            aria-pressed={!esEstudiante}
            disabled={cargando}
            onClick={() => cambiarTipo("personal")}
          >
            <Users aria-hidden="true" size={17} />
            Personal
          </button>
        </div>

        <form className={styles.form} onSubmit={enviar} noValidate>
          <div className={styles.field}>
            <label htmlFor="identificador">
              {esEstudiante ? "NIE" : "Correo institucional"}
            </label>
            <div className={styles.inputWrap}>
              <IconoIdentificador aria-hidden="true" size={18} />
              <input
                id="identificador"
                name="identificador"
                type={esEstudiante ? "text" : "email"}
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                autoComplete="username"
                inputMode={esEstudiante ? "numeric" : "email"}
                autoCapitalize="none"
                spellCheck={false}
                placeholder={esEstudiante ? "Tu número de estudiante" : "nombre@centro.edu.sv"}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="secreto">{etiquetaSecreto}</label>
            <div className={`${styles.inputWrap} ${styles.secretWrap}`}>
              <LockKeyhole aria-hidden="true" size={17} />
              <input
                id="secreto"
                name="secreto"
                type={mostrarSecreto ? "text" : "password"}
                value={secreto}
                onChange={(e) => setSecreto(e.target.value)}
                autoComplete="current-password"
                inputMode={esEstudiante ? "numeric" : "text"}
                autoCapitalize="none"
                spellCheck={false}
                placeholder={esEstudiante ? "Seis dígitos" : "Tu contraseña"}
              />
              <button
                className={styles.visibility}
                type="button"
                aria-controls="secreto"
                aria-label={`${accionVisibilidad} ${esEstudiante ? "PIN" : "contraseña"}`}
                onClick={() => setMostrarSecreto(!mostrarSecreto)}
              >
                <IconoVisibilidad aria-hidden="true" size={18} />
              </button>
            </div>
          </div>

          {error && (
            <p className={styles.error} role="alert">
              <AlertCircle aria-hidden="true" size={17} />
              {error}
            </p>
          )}

          <button
            className={styles.submit}
            type="submit"
            disabled={cargando || !identificador || !secreto}
          >
            {cargando ? "Entrando…" : "Entrar"}
            {!cargando && <ArrowRight aria-hidden="true" size={18} />}
          </button>
        </form>

        <footer className={styles.help}>
          {esEstudiante ? (
            <>
              <a href="/activar">Activa tu cuenta</a>
              <p>Usa el código que te dio tu centro educativo.</p>
            </>
          ) : (
            <>
              <strong>¿Olvidaste tu contraseña?</strong>
              <p>Solicita una contraseña provisional a Dirección.</p>
            </>
          )}
        </footer>
    </MarcoAcceso>
  );
}
