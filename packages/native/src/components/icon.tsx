import { type ContractProps, iconContract } from '@joralvmel/cosmos-core';
import { type IconDefinition, isIconDefinition } from '@joralvmel/cosmos-icons';
import { useContext } from 'react';
import { Platform, processColor } from 'react-native';
import { Circle, Ellipse, Line, Path, Polygon, Polyline, Rect, Svg } from 'react-native-svg';
import { IconColorContext } from '../internal/icon-color.js';
import { useTheme } from '../theme/theme-provider.js';

type ContractIconProps = ContractProps<
  typeof iconContract,
  'native',
  { IconDefinition: IconDefinition }
>;

export interface IconProps extends ContractIconProps {
  icon: ContractIconProps['icon'];
}

/** Props handled by the native component; checked against the contract by the drift test. */
export const iconPropNames = [
  'icon',
  'size',
  'variant',
  'color',
  'label',
] as const satisfies readonly (keyof ContractIconProps)[];

const dimensions = { sm: 16, md: 20, lg: 24 } as const;
/** Standard Lucide stroke width in viewBox units; scales with the icon. */
const strokeWidth = 2;
const svgNodes = {
  path: Path,
  circle: Circle,
  ellipse: Ellipse,
  line: Line,
  polyline: Polyline,
  polygon: Polygon,
  rect: Rect,
};

function resolveColor(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    /url\s*\(|javascript:|[;{}\\]/i.test(value) ||
    [...value].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  )
    throw new TypeError('Icon color must be a supported color without a URL.');
  const css = (globalThis as { CSS?: { supports: (property: string, value: string) => boolean } })
    .CSS;
  const processed = Platform.OS === 'web' ? undefined : processColor(value);
  const supported =
    Platform.OS === 'web'
      ? !css || css.supports('color', value)
      : processed !== undefined && processed !== null;
  if (!supported) throw new TypeError('Icon color must be a supported color without a URL.');
  return value;
}

/** Native icon renderer using react-native-svg and the inherited or theme foreground color. */
export function Icon({
  icon,
  size = iconContract.props.size.default,
  variant = iconContract.props.variant.default,
  color = iconContract.props.color.default,
  label,
}: IconProps) {
  const theme = useTheme();
  const inheritedColor = useContext(IconColorContext);
  if (!isIconDefinition(icon)) {
    throw new TypeError('Icon requires a valid IconDefinition in its "icon" property.');
  }
  if (
    !(typeof size === 'number' && Number.isFinite(size) && size > 0) &&
    size !== 'sm' &&
    size !== 'md' &&
    size !== 'lg'
  )
    throw new TypeError('Icon size must be sm, md, lg or a positive finite number.');
  if (!(iconContract.props.variant.values as readonly unknown[]).includes(variant))
    throw new TypeError('Icon variant must be outline or filled.');
  // currentColor follows the parent control (IconButton, TextField, etc.) or the theme foreground.
  const paint = resolveColor(
    color === 'currentColor'
      ? inheritedColor === undefined || inheritedColor === 'currentColor'
        ? theme.colors.fg
        : inheritedColor
      : color
  );
  const name = typeof label === 'string' ? label.trim() : '';
  const decorative = !name;
  const dimension = typeof size === 'number' ? size : dimensions[size];
  const accessibility =
    Platform.OS === 'web'
      ? {
          'aria-hidden': decorative ? true : undefined,
          role: decorative ? undefined : ('img' as const),
          'aria-label': decorative ? undefined : name,
          // RN Web maps focusable=false to tabindex=-1, which still permits pointer focus.
          // Passive SVGs need no focus prop: they are not focusable by default.
        }
      : {
          accessible: !decorative,
          accessibilityRole: decorative ? undefined : ('image' as const),
          accessibilityLabel: decorative ? undefined : name,
          accessibilityElementsHidden: decorative,
          importantForAccessibility: decorative
            ? ('no-hide-descendants' as const)
            : ('yes' as const),
        };

  // Root color also resolves currentColor node fills (e.g. brain-circuit dots), as on the web;
  // explicit node fills keep their own paint. The filled variant only changes the inherited root fill.
  return (
    <Svg
      width={dimension}
      height={dimension}
      viewBox={icon.viewBox}
      color={paint}
      fill={variant === 'filled' ? paint : 'none'}
      stroke={paint}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...accessibility}
    >
      {icon.nodes.map(([tag, attributes], index) => {
        const Node = svgNodes[tag];
        // biome-ignore lint/suspicious/noArrayIndexKey: Static SVG node order is intrinsic to each icon definition.
        return <Node key={`${tag}-${index}`} {...attributes} />;
      })}
    </Svg>
  );
}
