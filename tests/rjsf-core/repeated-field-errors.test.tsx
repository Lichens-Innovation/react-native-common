import type { FieldErrorProps } from '@rjsf/utils';
import { screen } from '@testing-library/react-native';
import { PaperFieldErrorTemplate } from '../../src/components/rjsf/templates/paper-field-error-template';
import { renderWithProviders } from './render-with-providers';

describe('repeated-field-errors', () => {
  describe('PaperFieldErrorTemplate', () => {
    it('shows repeated messages without duplicate React keys', async () => {
      // arrange
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const props = { errors: ['required', 'too short', 'required'] } as unknown as FieldErrorProps;

      // act
      await renderWithProviders(<PaperFieldErrorTemplate {...props} />);

      // assert
      expect(screen.getAllByText('required')).toHaveLength(2);
      expect(screen.getByText('too short')).toBeOnTheScreen();
      expect(errorSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });
});
