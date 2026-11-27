using NeetPrepAI.Core.Enums;

namespace NeetPrepAI.Core.Entities;

public class Question
{
    public Guid Id { get; set; }
    public Subject Subject { get; set; }
    public string Chapter { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public List<string> Options { get; set; } = [];
    public int CorrectOption { get; set; }          // SCQ: single correct index
    public List<int> CorrectOptions { get; set; } = []; // MCQ: all correct indices
    public string QuestionType { get; set; } = "SCQ"; // "SCQ" or "MCQ"
    public string? Explanation { get; set; }
    public string? ImageKey { get; set; }
    public string? SourceTestCode { get; set; }  // e.g. AIATS-1, uploaded paper
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
