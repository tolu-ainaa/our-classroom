// The package has no types of its own. These are the three parts we use.
declare module 'govuk-frontend' {
  export class CharacterCount {
    constructor(root: Element, config: { maxlength: number });
  }
  export class ErrorSummary {
    constructor(root: Element);
  }
  export class NotificationBanner {
    constructor(root: Element);
  }
}
