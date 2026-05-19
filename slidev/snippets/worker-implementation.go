func main() {
    taskConfig := worker.ProcessWorkItemTaskConfig{
        Name: "tooth-recognition-task",

        Run: func(ctx context.Context, item *lro.ClaimWorkItemResult) (*anypb.Any, error) {
            // 1. Unmarshal input
            request := &toothrecognition.RecognizeTeethRequest{}
            item.InputData.UnmarshalTo(request)

            // 2. Run AI computation (minutes to hours)
            result, err := runModel(ctx, request.ScanId)
            if err != nil {
                return nil, fmt.Errorf("inference failed: %w", err)
            }

            // 3. Return result
            return anypb.New(&toothrecognition.Response{
                Teeth: result.Teeth,
                Confidence: result.Confidence,
            })
        },

        GetProductVersion: func(ctx context.Context) (string, error) {
            return os.Getenv("WORKER_VERSION"), nil // e.g., "2.1.5"
        },
    }

    worker.Run(ctx, "lro-service:8080", "worker-pod-abc", taskConfig,
        worker.WithMaxConcurrency(4),
        worker.WithClaimDuration(120*time.Second),
        worker.WithClaimRenewal(60*time.Second),
    )
}
