import { registerRootComponent } from 'expo';
import { StrictMode } from 'react';
import App from './src/app/App';

function Root() {
	return (
		<StrictMode>
			<App />
		</StrictMode>
	);
}

registerRootComponent(Root);
