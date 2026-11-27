using NeetPrepAI.Core.Enums;

namespace NeetPrepAI.Core.DTOs;

public record QuestionDto(
    Guid Id,
    Subject Subject,
    string Chapter,
    string Text,
    List<string> Options,
    int CorrectOption,
    List<int> CorrectOptions,
    string QuestionType,
    string? Explanation,
    string? ImageUrl);

public record CreateQuestionRequest(
    Subject Subject,
    string Chapter,
    string Text,
    List<string> Options,
    int CorrectOption,
    string? Explanation);

public record UpdateQuestionRequest(
    string? Chapter,
    string? Text,
    List<string>? Options,
    int? CorrectOption,
    string? Explanation);
