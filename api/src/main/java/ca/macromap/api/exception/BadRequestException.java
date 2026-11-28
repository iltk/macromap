package ca.macromap.api.exception;

/** A request whose values are out of range; answered with 400. */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
