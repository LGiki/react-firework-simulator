import { FireworkSimulator } from "./index";

export default function App() {
  return (
    <FireworkSimulator
      style={{ width: "100vw", height: "100vh" }}
      soundEnabled
      config={{
        shell: "Ring",
        size: "4",
        quality: "3", // QUALITY_HIGH
        skyLighting: "1", // SKY_LIGHT_NORMAL
        autoLaunch: true,
        finale: false,
      }}
    />
  );
}
