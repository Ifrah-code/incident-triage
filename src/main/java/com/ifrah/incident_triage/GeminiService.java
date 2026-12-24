package com.ifrah.incident_triage;


import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class GeminiService {

    record Part(String text) {}
    record Content(List<Part> parts) {}
    record Candidate(Content content) {}
    record Response(List<Candidate> candidates) {}

    private final IncidentService incidents;
    private final RestClient client = RestClient.create();

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.model}")
    private String model;

    public GeminiService(IncidentService incidents) {
        this.incidents = incidents;
    }

    public String suggest(Long id) {
        Incident incident = incidents.findById(id);

        StringBuilder prompt = new StringBuilder(
        		"Suggest a priority, likely cause and next steps. "
        				+ "P1: everyone is blocked. P2: major partial problem. "
        				+ "P3: minor problem. P4: no real user impact yet. "
        				+ "Start with 'Priority: P1', P2, P3 or P4. "
        				+ "Keep it short and say if you are unsure."
                + incident.getTitle() + ". " + incident.getDescription());

        for (Incident old : incidents.findSimilar(id)) {
            prompt.append("\nPast incident ").append(old.getId())
                  .append(": ").append(old.getTitle())
                  .append(". Fix: ").append(old.getResolution());
        }

        Map<String, Object> body = Map.of("contents",
                List.of(Map.of("parts",
                        List.of(Map.of("text", prompt.toString())))));

        try {
            Response response = client.post()
                    .uri("https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .body(body)
                    .retrieve()
                    .body(Response.class);

            return response.candidates().get(0).content().parts().get(0).text();
        } catch (Exception e) {
            System.out.println("Gemini call failed: " + e.getMessage());
            return "AI suggestion unavailable. Please triage manually.";
        }
    }
}