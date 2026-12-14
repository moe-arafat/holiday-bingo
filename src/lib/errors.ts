export class GameError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GameError";
    this.status = status;
  }
}
