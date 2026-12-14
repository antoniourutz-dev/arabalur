'use strict';
importScripts('energy-model.js', 'factory-core.js');
self.onmessage = ({ data: { p, work, sun } }) => {
  for (let i = 0; i < work.length; i++) {
    const { d, parks } = work[i];
    const systems = Object.fromEntries(
      parks.map((k) => [k, factoryCore.options(p, d, sun[k])]),
    );
    self.postMessage({ i, systems });
  }
};
