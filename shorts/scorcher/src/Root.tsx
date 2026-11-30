import React from "react";
import { Composition } from "remotion";
import { Scorcher, SC_FRAMES } from "./sc/Scorcher";
export const Root: React.FC = () => <Composition id="Scorcher" component={Scorcher} durationInFrames={SC_FRAMES} fps={30} width={1080} height={1920} />;
