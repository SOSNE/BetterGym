import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { BodySilhouette } from '@/components/BodySilhouette';

const opacityOf = (root: renderer.ReactTestInstance, id: string) =>
  root.findAllByProps({ testID: id })[0].props.fillOpacity as number;

describe('BodySilhouette', () => {
  it('lights trained parts on the right views, stronger for more exercises', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<BodySilhouette counts={{ legs: 2, back: 1 }} />);
    });
    const root = tree.root;
    expect(opacityOf(root, 'body-front-legs')).toBe(1);
    expect(opacityOf(root, 'body-back-back')).toBeLessThan(opacityOf(root, 'body-front-legs'));
    expect(opacityOf(root, 'body-front-chest')).toBe(1); // untrained: neutral fill, no fade
    expect(root.findAllByProps({ testID: 'body-front-back' })).toHaveLength(0);
    expect(root.findAllByProps({ testID: 'body-back-chest' })).toHaveLength(0);
    await act(async () => {
      tree.unmount();
    });
  });
});
