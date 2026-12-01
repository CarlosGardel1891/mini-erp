namespace MiniErp.Core.Exceptions;

/// <summary>
/// A business rule was violated. The message is user-facing (Spanish).
/// </summary>
public class DomainException(string message) : Exception(message);

public class NotFoundException(string message) : Exception(message);
