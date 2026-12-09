import { useEffect, useState } from "react";
import { useServices } from "../app/services";
import { LivingPortrait } from "./LivingPortrait";
import { frameStyle, type PortraitFrame } from "./portraitFrame";
import type { PortraitRig, Vital } from "./portraitMotion";
import { Seal } from "./Seal";

/** Retrato do personagem; sem retrato (ou se a leitura falhar), mostra o selo com a inicial. */
export function Portrait(props: {
  profileId: string;
  portrait: string | null | undefined;
  name: string;
  edition: "2014" | "2024";
  size?: "s" | "m" | "l";
  /** Retrato vivo: com as marcações, respira e pisca conforme o estado do personagem. */
  rig?: PortraitRig | null;
  vital?: Vital;
  /** Enquadramento escolhido pelo jogador (aproximar o rosto); sem ele, o quadrado central. */
  frame?: PortraitFrame | null | undefined;
}) {
  const { storage } = useServices();
  const [loaded, setLoaded] = useState<{ name: string; src: string } | null>(null);

  useEffect(() => {
    if (!props.portrait) return;
    let current = true;
    const name = props.portrait;
    storage
      .readPortrait(props.profileId, name)
      .then((src) => current && setLoaded({ name, src }))
      .catch(() => current && setLoaded(null)); // arquivo ausente: volta ao selo, sem quebrar a tela
    return () => {
      current = false;
    };
  }, [storage, props.profileId, props.portrait]);

  const size = props.size ?? "m";
  if (props.portrait && loaded?.name === props.portrait) {
    if (props.rig)
      return (
        <LivingPortrait
          src={loaded.src}
          rig={props.rig}
          vital={props.vital ?? "ok"}
          className={`portrait portrait-${size}`}
          edition={props.edition}
          frame={props.frame}
        />
      );
    if (props.frame)
      return (
        <span className={`portrait portrait-${size} portrait-framed`} data-edition={props.edition}>
          <img src={loaded.src} alt="" style={frameStyle(props.frame)} />
        </span>
      );
    return (
      <img className={`portrait portrait-${size}`} src={loaded.src} alt="" data-edition={props.edition} />
    );
  }
  return <Seal name={props.name} edition={props.edition} small={size === "s"} />;
}
