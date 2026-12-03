"use strict";

const LIFETIMES = new Set(["singleton", "scoped", "transient"]);

class DIContainer {
    constructor(root = null) {
        this.root = root || this;
        this.registrations = this.root === this ? new Map() : null;
        this.singletons = this.root === this ? new Map() : null;
        this.scopedInstances = new Map();
        this.disposables = [];
        this.disposed = false;
    }

    register(token, factory, lifetime = "transient") {
        this._assertActive();
        if (this !== this.root) throw new Error("Register on the root container");
        if (typeof factory !== "function") throw new TypeError("Factory must be a function");
        if (!LIFETIMES.has(lifetime)) throw new Error(`Unknown lifetime: ${lifetime}`);
        if (this.registrations.has(token)) throw new Error(`Already registered: ${String(token)}`);

        this.registrations.set(token, { factory, lifetime });
        return this;
    }

    createScope() {
        this._assertActive();
        return new DIContainer(this.root);
    }

    resolve(token) {
        return this._resolve(token, []);
    }

    _resolve(token, stack) {
        this._assertActive();

        const registration = this.root.registrations.get(token);
        if (!registration) throw new Error(`Not registered: ${String(token)}`);

        const cycleIndex = stack.findIndex((entry) => entry.token === token);
        if (cycleIndex !== -1) {
            const chain = [...stack.slice(cycleIndex).map((item) => String(item.token)), String(token)];
            throw new Error(`Circular dependency: ${chain.join(" -> ")}`);
        }

        const { factory, lifetime } = registration;
        const parent = stack[stack.length - 1];

        // Singleton не должен захватывать зависимости с более коротким сроком жизни.
        if (parent?.lifetime === "singleton" && lifetime !== "singleton") {
            throw new Error(`Singleton cannot depend on ${lifetime}: ${String(token)}`);
        }

        const nextStack = [...stack, { token, lifetime }];

        if (lifetime === "singleton") {
            if (!this.root.singletons.has(token)) {
                this.root.singletons.set(token, this._create(token, factory, nextStack, this.root));
            }
            return this.root.singletons.get(token);
        }

        if (lifetime === "scoped") {
            if (this === this.root) throw new Error(`Scoped dependency requires a scope: ${String(token)}`);
            if (!this.scopedInstances.has(token)) {
                this.scopedInstances.set(token, this._create(token, factory, nextStack, this));
            }
            return this.scopedInstances.get(token);
        }

        return this._create(token, factory, nextStack, this);
    }

    _create(token, factory, stack, owner) {
        const resolver = { resolve: (dependency) => this._resolve(dependency, stack) };
        const instance = factory(resolver);
        if (instance === null || instance === undefined) {
            throw new Error(`Factory returned invalid instance: ${String(token)}`);
        }

        if (typeof instance.dispose === "function" || typeof instance.close === "function") {
            owner.disposables.push(instance);
        }
        return instance;
    }

    async dispose() {
        if (this.disposed) return;
        this.disposed = true;
        const errors = [];

        for (const instance of this.disposables.reverse()) {
            try {
                if (typeof instance.dispose === "function") await instance.dispose();
                else if (typeof instance.close === "function") await instance.close();
            } catch (error) {
                errors.push(error);
            }
        }

        this.disposables.length = 0;
        this.scopedInstances.clear();
        if (this === this.root) this.singletons.clear();

        if (errors.length) throw new AggregateError(errors, "Dependency disposal failed");
    }

    _assertActive() {
        if (this.disposed) throw new Error("Container or scope is disposed");
    }
}

module.exports = DIContainer;
