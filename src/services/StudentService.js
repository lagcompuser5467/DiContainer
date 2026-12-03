"use strict";

class StudentService {
    constructor() {
        this.requestId = `scope-${Math.random().toString(36).slice(2, 9)}`;
    }

    getStudent(id) {
        if (!id) return null;
        return { id, name: "Иван Петров", group: "ИС-31" };
    }
}
module.exports = StudentService;
