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



//ifrah@IfrahsMcBookNeo incident-triage % node evaluate.mjs
//Payment requests failing: match=yes expected=P1 AI=P1
//Order API slow: match=yes expected=P2 AI=P1
//Profile page broken after update: match=yes expected=P3 AI=P2
//Cart service errors: match=yes expected=P1 AI=P1
//Orders not saving: match=yes expected=P1 AI=P1
//Slow account lookups: match=yes expected=P2 AI=P2
//Admin report query error: match=yes expected=P3 AI=P3
//Nightly job stopped: match=yes expected=P3 AI=P1
//Uploads failing: match=yes expected=P1 AI=P1
//Disk usage warning: match=yes expected=P4 AI=P3
//Website shows security warning: match=yes expected=P1 AI=P1
//Partner integration rejected: match=no expected=P2 AI=P1
//Staging certificate expiring: match=yes expected=P4 AI=P3
//Recommendation pods crashing: match=yes expected=P2 AI=P1
//Search unavailable: match=yes expected=P1 AI=P1
//Test environment restarting: match=yes expected=P4 AI=P2
//Password reset emails late: match=yes expected=P2 AI=P2
//SMS alerts delayed: match=yes expected=P2 AI=P2
//Weekly newsletter slow: match=yes expected=P4 AI=P2
//Invoices not arriving: match=no expected=P3 AI=P2
//
//Match in top three: 18/20
//Priority agreement: 10/20 answered (0 unanswered)
//ifrah@IfrahsMcBookNeo incident-triage % 
