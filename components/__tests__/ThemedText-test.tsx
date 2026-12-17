import * as React from 'react';
import renderer, { act } from 'react-test-renderer';

import { AppThemeProvider } from '@/contexts/ThemeContext';

import { ThemedText } from '../ThemedText';

it('renders correctly', () => {
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
        <ThemedText>Snapshot test!</ThemedText>
      </AppThemeProvider>
    );
  });

  expect(tree!.toJSON()).toMatchSnapshot();
});
