package com.ifrah.incident_triage;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IncidentService {

    private final IncidentRepository repository;

    public IncidentService(IncidentRepository repository) {
        this.repository = repository;
    }

    public Incident create(Incident request) {
        if (isBlank(request.getTitle()) || isBlank(request.getDescription())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Title and description are required");
        }
        Incident incident = new Incident();
        incident.setTitle(request.getTitle());
        incident.setDescription(request.getDescription());
        incident.setService(request.getService());
        return repository.save(incident);
    }

    public List<Incident> findAll() {
        return repository.findAll();
    }

    public Incident findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public Incident update(Long id, Incident changes) {
        Incident incident = findById(id);
        if (changes.getPriority() != null) {
            incident.setPriority(changes.getPriority());
        }
        if (changes.getResolution() != null) {
            incident.setResolution(changes.getResolution());
        }
        return repository.save(incident);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
    
    //Find the old one
    public List<Incident> findSimilar(Long id) {
        Set<String> target = words(findById(id));

        return repository.findAll().stream()
                .filter(i -> !i.getId().equals(id) && i.getResolution() != null)
                .filter(i -> overlap(target, words(i)) > 0)
                .sorted(Comparator.comparingLong((Incident i) -> overlap(target, words(i))).reversed())
                .limit(3)
                .toList();
    }

    private Set<String> words(Incident i) {
        String text = (i.getTitle() + " " + i.getDescription()).toLowerCase();
        return Arrays.stream(text.split("\\W+"))
                .filter(w -> w.length() > 3)
                .collect(Collectors.toSet());
    }

    private long overlap(Set<String> a, Set<String> b) {
        return b.stream().filter(a::contains).count();
    }
}


