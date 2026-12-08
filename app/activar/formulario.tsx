"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  IdCard,
  Ticket,
} from "lucide-react";
import { useActionState, useState } from "react";
import styles from "../acceso.module.css";
import { activar } from "./acciones";

export default function Formulario() {
  const [estado, accion, pendiente] = useActionState(activar, null);
  const [nie, setNie] = useState("");
  const [codigo, setCodigo] = useState("");
  const [pin, setPin] = useState("");
  const [repetir, setRepetir] = useState("");
  const [mostrarPin, setMostrarPin] = useState(false);

  const tipoPin = mostrarPin ? "text" : "password";
  const IconoVisibilidad = mostrarPin ? EyeOff : Eye;

  return (
    <>
      <form action={accion} className={styles.form} aria-busy={pendiente}>
        <div className={styles.field}>
          <label htmlFor="nie">NIE</label>
          <div className={styles.inputWrap}>
            <IdCard size={18} aria-hidden="true" />
            <input
              id="nie"
              name="nie"
              inputMode="numeric"
              autoComplete="username"
              placeholder="Tu número de estudiante"
              value={nie}
              onChange={(e) => setNie(e.target.value)}
              required
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="codigo">Código de activación</label>
          <div className={styles.inputWrap}>
            <Ticket size={18} aria-hidden="true" />
            <input
              id="codigo"
              name="codigo"
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="ABCD-2345"
              className="uppercase"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              required
            />
          </div>
        </div>

        <fieldset className={styles.pinGroup} aria-describedby="pin-ayuda">
          <legend>Crea tu PIN</legend>
          <div className={styles.pinFields}>
            <div className={styles.field}>
              <label htmlFor="pin">PIN nuevo</label>
              <div className={styles.inputWrap}>
                <input
                  id="pin"
                  name="pin"
                  type={tipoPin}
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="repetir">Confirmar PIN</label>
              <div className={styles.inputWrap}>
                <input
                  id="repetir"
                  name="repetir"
                  type={tipoPin}
                  inputMode="numeric"
                  autoComplete="new-password"
                  maxLength={6}
                  value={repetir}
                  onChange={(e) => setRepetir(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>
          <div className={styles.pinHelp}>
            <p id="pin-ayuda">Elige un PIN de seis dígitos.</p>
            <button
              type="button"
              aria-controls="pin repetir"
              onClick={() => setMostrarPin(!mostrarPin)}
            >
              <IconoVisibilidad size={17} aria-hidden="true" />
              {mostrarPin ? "Ocultar PIN" : "Mostrar PIN"}
            </button>
          </div>
        </fieldset>

        {estado?.error && (
          <p className={styles.error} role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            {estado.error}
          </p>
        )}

        <button type="submit" className={styles.submit} disabled={pendiente}>
          {pendiente ? "Activando…" : "Activar y entrar"}
          {!pendiente && <ArrowRight size={18} aria-hidden="true" />}
        </button>
      </form>

      <footer className={styles.help}>
        <a href="/entrar" className="gap-2">
          <ArrowLeft size={15} aria-hidden="true" />
          Volver al inicio de sesión
        </a>
      </footer>
    </>
  );
}
