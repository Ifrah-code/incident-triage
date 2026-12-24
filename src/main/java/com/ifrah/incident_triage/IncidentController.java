package com.ifrah.incident_triage;


import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {

    private final IncidentService service;
    private final GeminiService gemini;

    public IncidentController(IncidentService service, GeminiService gemini) {
        this.service = service;
        this.gemini = gemini;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Incident create(@RequestBody Incident incident) {
        return service.create(incident);
    }

    @GetMapping
    public List<Incident> findAll() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public Incident findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PatchMapping("/{id}")
    public Incident update(@PathVariable Long id, @RequestBody Incident changes) {
        return service.update(id, changes);
    }

    @GetMapping("/{id}/similar")
    public List<Incident> findSimilar(@PathVariable Long id) {
        return service.findSimilar(id);
    }

    @GetMapping("/{id}/suggest")
    public String suggest(@PathVariable Long id) {
        return gemini.suggest(id);
    }
}