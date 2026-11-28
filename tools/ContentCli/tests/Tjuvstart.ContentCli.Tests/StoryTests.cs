namespace Tjuvstart.ContentCli.Tests;

public sealed class StoryTests : IDisposable
{
    private readonly ContentFixture _content = new();

    public void Dispose() => _content.Dispose();

    private static string Question(string id, string level = "A2", int answer = 0) =>
        $$"""{ "id": "{{id}}", "type": "multiple-choice", "skill": "reading", "level": "{{level}}", "descriptors": ["A2-R-01"], "difficulty": 1000, "prompt": "Hvem?", "options": ["Kari", "Per"], "answer": {{answer}} }""";

    private void WriteStory(string folder, string id, string level, params string[] questions) =>
        _content.Write(Path.Combine(ContentLoader.StoriesFolder, folder, $"{id}.json"), $$"""
            { "id": "{{id}}", "level": "{{level}}", "title": "Nøkkelen", "teaser": "Kari finner ikke nøkkelen.",
              "review": "pending", "paragraphs": ["Kari kom hjem. Hun hadde ingen nøkkel.", "«Hei!» sa Per."],
              "questions": [ {{string.Join(",", questions)}} ] }
            """);

    [Fact]
    public void Loads_a_story_as_a_text_with_reading_questions()
    {
        _content.WriteDescriptors(("A2-R-01", "reading"));
        WriteStory("a2", "story-key", "A2", Question("story-key-01"), Question("story-key-02"));

        var content = ContentLoader.Load(_content.Root);

        Assert.Empty(ContentValidator.Validate(content));
        var story = Assert.Single(content.Stories);
        Assert.Equal("Kari kom hjem. Hun hadde ingen nøkkel.\n«Hei!» sa Per.", story.Text);
        Assert.Equal(["story-key-01", "story-key-02"], story.Items.Select(i => i.Id));
        Assert.Empty(content.Lessons);
    }

    [Fact]
    public void Rejects_a_story_in_the_wrong_folder_or_with_questions_at_another_level()
    {
        _content.WriteDescriptors(("A2-R-01", "reading"));
        WriteStory("b1", "story-key", "A2", Question("story-key-01"), Question("story-key-02", level: "B1"));

        var issues = ContentValidator.Validate(ContentLoader.Load(_content.Root));

        Assert.Contains(issues, i => i.Message.Contains("does not match folder 'b1'"));
        Assert.Contains(issues, i => i.Message.Contains("'story-key-02' is level B1"));
    }

    [Fact]
    public void Checks_story_questions_like_lesson_items()
    {
        _content.WriteDescriptors(("A2-R-01", "reading"));
        WriteStory("a2", "story-key", "A2", Question("story-key-01", answer: 5), Question("story-key-01"));

        var issues = ContentValidator.Validate(ContentLoader.Load(_content.Root));

        Assert.Contains(issues, i => i.Message.Contains("answer index 5 is out of range"));
        Assert.Contains(issues, i => i.Message.Contains("Duplicate item id 'story-key-01'"));
    }

    [Fact]
    public void Rejects_a_story_id_without_the_story_prefix()
    {
        _content.WriteDescriptors(("A2-R-01", "reading"));
        WriteStory("a2", "key", "A2", Question("story-key-01"), Question("story-key-02"));

        var issues = ContentValidator.Validate(ContentLoader.Load(_content.Root));

        Assert.Contains(issues, i => i.File.EndsWith("key.json") && i.Message.StartsWith("Schema"));
    }

    [Fact]
    public void Includes_stories_in_audio_vocabulary_and_review_reports()
    {
        _content.WriteDescriptors(("A2-R-01", "reading"));
        WriteStory("a2", "story-key", "A2", Question("story-key-01"), Question("story-key-02"));

        var content = ContentLoader.Load(_content.Root);

        var texts = SpeechManifest.Build(content).Select(e => e.Text);
        Assert.Contains("Kari kom hjem.", texts);
        Assert.Contains("«Hei!» sa Per.", texts);
        Assert.Contains("nøkkel", Assert.Single(VocabularyCoverage.Build(content)).Missing);
        Assert.Contains("Stories waiting for review: story-key.", ReviewReport.ToMarkdown(content));
    }
}
