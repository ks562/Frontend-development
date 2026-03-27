import { Option, MakeOptionInput } from '../block-kit';

export function lookupOption(
  options: MakeOptionInput[],
  defaultOption: MakeOptionInput,
  input: string | undefined
): MakeOptionInput {
  if (!input) {
    return defaultOption;
  }
  const selection = options.find((option) => {
    if (option instanceof Option) {
      return input === option.text.value;
    }
    if (typeof option === 'string') {
      return input === option;
    }
    return input === option.text;
  });
  if (!selection) {
    return defaultOption;
  }
  return selection;
}
