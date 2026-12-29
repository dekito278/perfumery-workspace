import React from 'react';
import JourneyScene from '@/scenes/journey/JourneyScene.jsx';
import scene from '@/scenes/wayback/scene.js';

const WaybackScene = (props) => <JourneyScene scene={scene} {...props} />;

export default WaybackScene;
