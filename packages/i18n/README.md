# @joralvmel/cosmos-i18n

Internationalization for [Cosmos UI](../../README.md).

> Status: early development. The API below is the current skeleton.

Message formatting with `{name}` arguments and `Intl` helpers.

```ts
import { createTranslator } from '@joralvmel/cosmos-i18n';

const t = createTranslator('es', { greeting: 'Hola, {name}' });
t.t('greeting', { name: 'Ada' }); // 'Hola, Ada'
t.list(['a', 'b', 'c']); // 'a, b y c'
```

Date Picker messages are shared in English and Spanish. Pass the English set as the translator
fallback so unsupported or missing translations stay readable:

```ts
import {
  createTranslator,
  datePickerMessages,
} from '@joralvmel/cosmos-i18n';

const datePickerTranslator = createTranslator(
  'es',
  datePickerMessages.es,
  datePickerMessages.en,
);
datePickerTranslator.t('datePicker.action'); // 'Elegir fecha'
datePickerTranslator.t('datePicker.invalidDate'); // 'Introduce una fecha válida.'
```

ICU plural/select and lazy locales are planned.

## License

MIT
