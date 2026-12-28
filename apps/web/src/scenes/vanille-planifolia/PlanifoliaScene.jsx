import React from 'react';
import JourneyScene from '@/scenes/journey/JourneyScene.jsx';
import scene from '@/scenes/vanille-planifolia/scene.js';

const PlanifoliaScene = (props) => <JourneyScene scene={scene} {...props} />;

export default PlanifoliaScene;
