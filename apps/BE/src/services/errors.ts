export class LabelNameTakenError extends Error {
  constructor(name: string) {
    super(`A label called "${name}" already exists`)
    this.name = "LabelNameTakenError"
  }
}

export class UnknownLabelError extends Error {
  constructor() {
    super("One or more labels do not exist")
    this.name = "UnknownLabelError"
  }
}
