using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

namespace Server.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OllamaController : ControllerBase
{
    private readonly HttpClient _httpClient;
    private readonly IHttpClientFactory _httpClientFactory;

    public OllamaController(HttpClient httpClient, IHttpClientFactory httpClientFactory)
    {
        _httpClient = httpClient;
        _httpClient.BaseAddress = new Uri("http://localhost:11434");
        _httpClientFactory = httpClientFactory;
    }

    [HttpGet("tags")]
    public async Task<IActionResult> GetTags(CancellationToken cancellationToken)
    {
        var response = await _httpClient.GetAsync("/api/tags", cancellationToken);
        response.EnsureSuccessStatusCode();
        var content = await response.Content.ReadAsStringAsync(cancellationToken);
        return Content(content, "application/json");
    }

    [HttpPost("chat")]
    public async Task Chat([FromBody] object payload, CancellationToken cancellationToken)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/chat")
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), System.Text.Encoding.UTF8, "application/json")
        };

        var response = await _httpClient.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        response.EnsureSuccessStatusCode();

        Response.ContentType = "application/x-ndjson";

        using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        await stream.CopyToAsync(Response.Body, cancellationToken);
    }
}

[ApiController]
[Route("api/tools")]
public class ToolsController : ControllerBase
{
    private readonly HttpClient _httpClient;
    private readonly string _skillsDirectory;

    public ToolsController(IHttpClientFactory httpClientFactory)
    {
        _httpClient = httpClientFactory.CreateClient();
        // Traverse up from Server/bin/Debug/net10.0 or similar to root
        var currentDir = Directory.GetCurrentDirectory();
        _skillsDirectory = Path.GetFullPath(Path.Combine(currentDir, "..", ".agents"));
    }

    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string q, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(q)) return BadRequest("Query is required.");

        try
        {
            var searxngUrl = $"http://localhost:8080/search?q={Uri.EscapeDataString(q)}&format=json";
            var response = await _httpClient.GetAsync(searxngUrl, cancellationToken);
            response.EnsureSuccessStatusCode();

            var data = await response.Content.ReadAsStringAsync(cancellationToken);
            return Content(data, "application/json");
        }
        catch (HttpRequestException ex)
        {
            // Fallback gracefully if SearXNG is offline to prevent crashing tool loops
            return Ok(new { results = new object[0], error = $"Search engine unreachable: {ex.Message}" });
        }
    }

    [HttpGet("skills")]
    public IActionResult GetSkills()
    {
        if (!Directory.Exists(_skillsDirectory))
        {
            return Ok(new { skills = Array.Empty<object>() });
        }

        var skills = new List<object>();
        foreach (var dir in Directory.GetDirectories(_skillsDirectory))
        {
            var skillName = new DirectoryInfo(dir).Name;
            var skillFile = Path.Combine(dir, "SKILL.md");
            
            if (System.IO.File.Exists(skillFile))
            {
                var content = System.IO.File.ReadAllText(skillFile);
                skills.Add(new { name = skillName, content = content });
            }
        }

        return Ok(new { skills });
    }
}
