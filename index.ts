import { registerRootComponent } from 'expo';

import { HomeHeader as LandLord } from './src/components/landlord/HomeHeader';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(LandLord);
