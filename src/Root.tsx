import React from "react";
import { Composition } from "remotion";
import { FbStory, storyDurationFrames } from "./fb-storytelling-skill/Story";

// Facebook storytelling saja — render di GitHub Actions.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      {["story06", "story07", "story08", "story09", "story10"].map((id) => (
        <Composition
          key={id}
          id={`FbStorySkill-${id}`}
          component={FbStory}
          durationInFrames={storyDurationFrames(id, 24)}
          fps={24}
          width={1080}
          height={1920}
          defaultProps={{ storyId: id }}
        />
      ))}
    </>
  );
};
