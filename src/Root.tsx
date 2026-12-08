import React from "react";
import { Composition, Folder } from "remotion";
import { TimelineProjectSchema } from "./schema/project";
import {
  TimelineComposition,
  calculateTimelineMetadata,
} from "./engine/TimelineComposition";
import {
  LONG_YOUTUBE_DEMO,
  SHORT_PODCAST_DEMO,
  SHORT_VIRAL_DEMO,
  SQUARE_PROMO_DEMO,
} from "./presets/demos";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="AI-Studio-Engine">
        <Composition
          id="Studio-Short-9x16"
          component={TimelineComposition}
          schema={TimelineProjectSchema}
          defaultProps={SHORT_VIRAL_DEMO}
          calculateMetadata={calculateTimelineMetadata}
        />
        <Composition
          id="Studio-Long-16x9"
          component={TimelineComposition}
          schema={TimelineProjectSchema}
          defaultProps={LONG_YOUTUBE_DEMO}
          calculateMetadata={calculateTimelineMetadata}
        />
        <Composition
          id="Studio-Square-1x1"
          component={TimelineComposition}
          schema={TimelineProjectSchema}
          defaultProps={SQUARE_PROMO_DEMO}
          calculateMetadata={calculateTimelineMetadata}
        />
      </Folder>

      <Folder name="Templates">
        <Composition
          id="Short-ViralHook"
          component={TimelineComposition}
          schema={TimelineProjectSchema}
          defaultProps={SHORT_VIRAL_DEMO}
          calculateMetadata={calculateTimelineMetadata}
        />
        <Composition
          id="Short-PodcastClip"
          component={TimelineComposition}
          schema={TimelineProjectSchema}
          defaultProps={SHORT_PODCAST_DEMO}
          calculateMetadata={calculateTimelineMetadata}
        />
        <Composition
          id="Long-YouTubePro"
          component={TimelineComposition}
          schema={TimelineProjectSchema}
          defaultProps={LONG_YOUTUBE_DEMO}
          calculateMetadata={calculateTimelineMetadata}
        />
      </Folder>
    </>
  );
};
