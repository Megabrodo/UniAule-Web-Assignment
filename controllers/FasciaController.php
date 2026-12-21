<?php
class FasciaController {
    private $repository;

    public function __construct(FasciaRepository $repository) {
        $this->repository = $repository;
    }

    public function index() {
        ResponseHelper::json($this->repository->getAll());
    }
}
