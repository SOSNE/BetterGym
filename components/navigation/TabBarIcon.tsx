// You can explore the built-in icon families and icons on the web at https://icons.expo.fyi/

import Ionicons from '@expo/vector-icons/Ionicons';
import { type IconProps } from '@expo/vector-icons/build/createIconSet';
import { type ComponentProps } from 'react';
import { type ColorValue } from 'react-native';

type IoniconsName = ComponentProps<typeof Ionicons>['name'];

type TabBarIconProps = Omit<IconProps<IoniconsName>, 'color'> & {
  // @react-navigation passes the full RN ColorValue (may include null/number);
  // Ionicons only accepts string | NativeColorValue.
  color?: ColorValue;
};

export function TabBarIcon({ style, color, ...rest }: TabBarIconProps) {
  return (
    <Ionicons
      size={28}
      style={[{ marginBottom: -3 }, style]}
      // shortcut: navigation theme colors are always string|OpaqueColorValue in practice
      color={(color ?? undefined) as IconProps<IoniconsName>['color']}
      {...rest}
    />
  );
}
