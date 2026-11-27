namespace NeetPrepAI.Core.DTOs;

public record RegisterRequest(string Name, string Email, string Password);
public record LoginRequest(string Email, string Password);
public record AuthResponse(string AccessToken, string RefreshToken);
public record RefreshRequest(string RefreshToken);

public record UserDto(string Id, string Name, string Email, string Role, string? ProfileImageUrl);
