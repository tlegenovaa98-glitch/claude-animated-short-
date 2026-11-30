import React from "react";
import { Composition } from "remotion";
import { Scorcher, SC_FRAMES } from "./sc/Scorcher";
export const Root: React.FC = () => <Composition id="Scorcher" component={Scorcher} durationInFrames={SC_FRAMES} fps={30} width={720} height={1280} />;
